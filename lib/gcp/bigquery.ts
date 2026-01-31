import { BigQuery } from '@google-cloud/bigquery'

const projectId = process.env.GCP_PROJECT_ID || 'ai-models-481415'
const datasetId = process.env.BIGQUERY_DATASET || 'exr_genai'
const tableId = process.env.BIGQUERY_TABLE || 'audit_logs'

let bigQueryClient: BigQuery | null = null

function getBigQueryClient(): BigQuery {
  if (!bigQueryClient) {
    bigQueryClient = new BigQuery({
      projectId,
      keyFilename: process.env.GOOGLE_APPLICATION_CREDENTIALS,
    })
  }
  return bigQueryClient
}

export interface AIMetrics {
  date: string
  totalRequests: number
  successfulRequests: number
  failedRequests: number
  avgLatencyMs: number
  totalInputTokens: number
  totalOutputTokens: number
  priorityIssuesFound: number
}

export interface AIRequestDetail {
  timestamp: string
  model: string
  latencyMs: number
  inputTokens: number
  outputTokens: number
  success: boolean
  hasVoiceContext: boolean
  priorityIssue: boolean
  errorMessage?: string
}

export async function runQuery<T>(query: string): Promise<T[]> {
  const bigquery = getBigQueryClient()

  const [job] = await bigquery.createQueryJob({
    query,
    location: 'US',
  })

  const [rows] = await job.getQueryResults()
  return rows as T[]
}

export async function getAIMetricsByDay(days: number = 7): Promise<AIMetrics[]> {
  const query = `
    SELECT
      DATE(publish_time) as date,
      COUNT(*) as totalRequests,
      COUNTIF(JSON_EXTRACT_SCALAR(data, '$.success') = 'true') as successfulRequests,
      COUNTIF(JSON_EXTRACT_SCALAR(data, '$.success') = 'false') as failedRequests,
      AVG(CAST(JSON_EXTRACT_SCALAR(data, '$.latency_ms') AS FLOAT64)) as avgLatencyMs,
      SUM(CAST(JSON_EXTRACT_SCALAR(data, '$.tokens_input') AS INT64)) as totalInputTokens,
      SUM(CAST(JSON_EXTRACT_SCALAR(data, '$.tokens_output') AS INT64)) as totalOutputTokens,
      COUNTIF(JSON_EXTRACT_SCALAR(data, '$.priority_issue') = 'true') as priorityIssuesFound
    FROM \`${projectId}.${datasetId}.${tableId}\`
    WHERE publish_time >= TIMESTAMP_SUB(CURRENT_TIMESTAMP(), INTERVAL ${days} DAY)
    GROUP BY date
    ORDER BY date DESC
  `

  const rows = await runQuery<{
    date: { value: string }
    totalRequests: number
    successfulRequests: number
    failedRequests: number
    avgLatencyMs: number
    totalInputTokens: number
    totalOutputTokens: number
    priorityIssuesFound: number
  }>(query)

  return rows.map((row) => ({
    date: row.date?.value || '',
    totalRequests: Number(row.totalRequests) || 0,
    successfulRequests: Number(row.successfulRequests) || 0,
    failedRequests: Number(row.failedRequests) || 0,
    avgLatencyMs: Number(row.avgLatencyMs) || 0,
    totalInputTokens: Number(row.totalInputTokens) || 0,
    totalOutputTokens: Number(row.totalOutputTokens) || 0,
    priorityIssuesFound: Number(row.priorityIssuesFound) || 0,
  }))
}

export async function getAIRequestDetails(
  days: number = 7,
  limit: number = 100
): Promise<AIRequestDetail[]> {
  const query = `
    SELECT
      publish_time as timestamp,
      JSON_EXTRACT_SCALAR(data, '$.model') as model,
      CAST(JSON_EXTRACT_SCALAR(data, '$.latency_ms') AS FLOAT64) as latencyMs,
      CAST(JSON_EXTRACT_SCALAR(data, '$.tokens_input') AS INT64) as inputTokens,
      CAST(JSON_EXTRACT_SCALAR(data, '$.tokens_output') AS INT64) as outputTokens,
      JSON_EXTRACT_SCALAR(data, '$.success') as success,
      JSON_EXTRACT_SCALAR(data, '$.has_voice_context') as hasVoiceContext,
      JSON_EXTRACT_SCALAR(data, '$.priority_issue') as priorityIssue,
      JSON_EXTRACT_SCALAR(data, '$.error_message') as errorMessage
    FROM \`${projectId}.${datasetId}.${tableId}\`
    WHERE publish_time >= TIMESTAMP_SUB(CURRENT_TIMESTAMP(), INTERVAL ${days} DAY)
    ORDER BY publish_time DESC
    LIMIT ${limit}
  `

  const rows = await runQuery<{
    timestamp: { value: string }
    model: string
    latencyMs: number
    inputTokens: number
    outputTokens: number
    success: string
    hasVoiceContext: string
    priorityIssue: string
    errorMessage: string | null
  }>(query)

  return rows.map((row) => ({
    timestamp: row.timestamp?.value || '',
    model: row.model || 'unknown',
    latencyMs: Number(row.latencyMs) || 0,
    inputTokens: Number(row.inputTokens) || 0,
    outputTokens: Number(row.outputTokens) || 0,
    success: row.success === 'true',
    hasVoiceContext: row.hasVoiceContext === 'true',
    priorityIssue: row.priorityIssue === 'true',
    errorMessage: row.errorMessage || undefined,
  }))
}

export async function getLatencyPercentiles(
  days: number = 7
): Promise<{ p50: number; p90: number; p95: number; p99: number }> {
  const query = `
    SELECT
      APPROX_QUANTILES(CAST(JSON_EXTRACT_SCALAR(data, '$.latency_ms') AS FLOAT64), 100)[OFFSET(50)] as p50,
      APPROX_QUANTILES(CAST(JSON_EXTRACT_SCALAR(data, '$.latency_ms') AS FLOAT64), 100)[OFFSET(90)] as p90,
      APPROX_QUANTILES(CAST(JSON_EXTRACT_SCALAR(data, '$.latency_ms') AS FLOAT64), 100)[OFFSET(95)] as p95,
      APPROX_QUANTILES(CAST(JSON_EXTRACT_SCALAR(data, '$.latency_ms') AS FLOAT64), 100)[OFFSET(99)] as p99
    FROM \`${projectId}.${datasetId}.${tableId}\`
    WHERE publish_time >= TIMESTAMP_SUB(CURRENT_TIMESTAMP(), INTERVAL ${days} DAY)
      AND JSON_EXTRACT_SCALAR(data, '$.success') = 'true'
  `

  const rows = await runQuery<{
    p50: number
    p90: number
    p95: number
    p99: number
  }>(query)

  return rows[0] || { p50: 0, p90: 0, p95: 0, p99: 0 }
}

export async function getVoiceContextImpact(
  days: number = 7
): Promise<{ withVoice: number; withoutVoice: number; voicePriorityRate: number; noVoicePriorityRate: number }> {
  const query = `
    SELECT
      COUNTIF(JSON_EXTRACT_SCALAR(data, '$.has_voice_context') = 'true') as withVoice,
      COUNTIF(JSON_EXTRACT_SCALAR(data, '$.has_voice_context') != 'true') as withoutVoice,
      SAFE_DIVIDE(
        COUNTIF(JSON_EXTRACT_SCALAR(data, '$.has_voice_context') = 'true' AND JSON_EXTRACT_SCALAR(data, '$.priority_issue') = 'true'),
        COUNTIF(JSON_EXTRACT_SCALAR(data, '$.has_voice_context') = 'true')
      ) as voicePriorityRate,
      SAFE_DIVIDE(
        COUNTIF(JSON_EXTRACT_SCALAR(data, '$.has_voice_context') != 'true' AND JSON_EXTRACT_SCALAR(data, '$.priority_issue') = 'true'),
        COUNTIF(JSON_EXTRACT_SCALAR(data, '$.has_voice_context') != 'true')
      ) as noVoicePriorityRate
    FROM \`${projectId}.${datasetId}.${tableId}\`
    WHERE publish_time >= TIMESTAMP_SUB(CURRENT_TIMESTAMP(), INTERVAL ${days} DAY)
  `

  const rows = await runQuery<{
    withVoice: number
    withoutVoice: number
    voicePriorityRate: number
    noVoicePriorityRate: number
  }>(query)

  return rows[0] || { withVoice: 0, withoutVoice: 0, voicePriorityRate: 0, noVoicePriorityRate: 0 }
}

export async function getTokenUsageByModel(
  days: number = 7
): Promise<{ model: string; inputTokens: number; outputTokens: number; requestCount: number }[]> {
  const query = `
    SELECT
      JSON_EXTRACT_SCALAR(data, '$.model') as model,
      SUM(CAST(JSON_EXTRACT_SCALAR(data, '$.tokens_input') AS INT64)) as inputTokens,
      SUM(CAST(JSON_EXTRACT_SCALAR(data, '$.tokens_output') AS INT64)) as outputTokens,
      COUNT(*) as requestCount
    FROM \`${projectId}.${datasetId}.${tableId}\`
    WHERE publish_time >= TIMESTAMP_SUB(CURRENT_TIMESTAMP(), INTERVAL ${days} DAY)
    GROUP BY model
    ORDER BY requestCount DESC
  `

  const rows = await runQuery<{
    model: string
    inputTokens: number
    outputTokens: number
    requestCount: number
  }>(query)

  return rows.map((row) => ({
    model: row.model || 'unknown',
    inputTokens: Number(row.inputTokens) || 0,
    outputTokens: Number(row.outputTokens) || 0,
    requestCount: Number(row.requestCount) || 0,
  }))
}

export async function getTotalAIStats(days: number = 7): Promise<{
  totalRequests: number
  successRate: number
  avgLatencyMs: number
  totalTokens: number
  priorityIssues: number
}> {
  const query = `
    SELECT
      COUNT(*) as totalRequests,
      SAFE_DIVIDE(COUNTIF(JSON_EXTRACT_SCALAR(data, '$.success') = 'true'), COUNT(*)) as successRate,
      AVG(CAST(JSON_EXTRACT_SCALAR(data, '$.latency_ms') AS FLOAT64)) as avgLatencyMs,
      SUM(CAST(JSON_EXTRACT_SCALAR(data, '$.tokens_input') AS INT64)) + SUM(CAST(JSON_EXTRACT_SCALAR(data, '$.tokens_output') AS INT64)) as totalTokens,
      COUNTIF(JSON_EXTRACT_SCALAR(data, '$.priority_issue') = 'true') as priorityIssues
    FROM \`${projectId}.${datasetId}.${tableId}\`
    WHERE publish_time >= TIMESTAMP_SUB(CURRENT_TIMESTAMP(), INTERVAL ${days} DAY)
  `

  const rows = await runQuery<{
    totalRequests: number
    successRate: number
    avgLatencyMs: number
    totalTokens: number
    priorityIssues: number
  }>(query)

  return {
    totalRequests: Number(rows[0]?.totalRequests) || 0,
    successRate: Number(rows[0]?.successRate) || 0,
    avgLatencyMs: Number(rows[0]?.avgLatencyMs) || 0,
    totalTokens: Number(rows[0]?.totalTokens) || 0,
    priorityIssues: Number(rows[0]?.priorityIssues) || 0,
  }
}
