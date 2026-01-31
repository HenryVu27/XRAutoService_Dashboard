// Pre-built query templates for Cloud Logging
export const logQueries = {
  activeDevices: (days: number) =>
    `timestamp >= "${daysAgoISO(days)}"`,

  scanEvents: (days: number) =>
    `timestamp >= "${daysAgoISO(days)}" AND jsonPayload.event_name="scan_initiated"`,

  errorEvents: (days: number) =>
    `timestamp >= "${daysAgoISO(days)}" AND (jsonPayload.event_name=~"error" OR jsonPayload.event_name="unity_error")`,

  voiceEvents: (days: number) =>
    `timestamp >= "${daysAgoISO(days)}" AND (jsonPayload.event_name="voice_input_started" OR jsonPayload.event_name="voice_input_completed")`,

  sessionEvents: (days: number) =>
    `timestamp >= "${daysAgoISO(days)}" AND (jsonPayload.event_name="session_start" OR jsonPayload.event_name="session_end")`,

  loginEvents: (days: number) =>
    `timestamp >= "${daysAgoISO(days)}" AND jsonPayload.event_name="user_login"`,

  byDevice: (deviceId: string, days: number) =>
    `timestamp >= "${daysAgoISO(days)}" AND jsonPayload.device_id="${deviceId}"`,

  byUser: (userId: string, days: number) =>
    `timestamp >= "${daysAgoISO(days)}" AND jsonPayload.user_id="${userId}"`,

  byEventType: (eventName: string, days: number) =>
    `timestamp >= "${daysAgoISO(days)}" AND jsonPayload.event_name="${eventName}"`,
}

// Pre-built BigQuery queries
export const bigQueryQueries = {
  dailyMetrics: (days: number) => `
    SELECT
      DATE(publish_time) as date,
      COUNT(*) as totalRequests,
      COUNTIF(JSON_EXTRACT_SCALAR(data, '$.success') = 'true') as successfulRequests,
      COUNTIF(JSON_EXTRACT_SCALAR(data, '$.success') = 'false') as failedRequests,
      AVG(CAST(JSON_EXTRACT_SCALAR(data, '$.latency_ms') AS FLOAT64)) as avgLatencyMs,
      SUM(CAST(JSON_EXTRACT_SCALAR(data, '$.tokens_input') AS INT64)) as totalInputTokens,
      SUM(CAST(JSON_EXTRACT_SCALAR(data, '$.tokens_output') AS INT64)) as totalOutputTokens
    FROM \`${process.env.GCP_PROJECT_ID}.${process.env.BIGQUERY_DATASET}.${process.env.BIGQUERY_TABLE}\`
    WHERE publish_time >= TIMESTAMP_SUB(CURRENT_TIMESTAMP(), INTERVAL ${days} DAY)
    GROUP BY date
    ORDER BY date DESC
  `,

  latencyPercentiles: (days: number) => `
    SELECT
      APPROX_QUANTILES(CAST(JSON_EXTRACT_SCALAR(data, '$.latency_ms') AS FLOAT64), 100)[OFFSET(50)] as p50,
      APPROX_QUANTILES(CAST(JSON_EXTRACT_SCALAR(data, '$.latency_ms') AS FLOAT64), 100)[OFFSET(90)] as p90,
      APPROX_QUANTILES(CAST(JSON_EXTRACT_SCALAR(data, '$.latency_ms') AS FLOAT64), 100)[OFFSET(95)] as p95,
      APPROX_QUANTILES(CAST(JSON_EXTRACT_SCALAR(data, '$.latency_ms') AS FLOAT64), 100)[OFFSET(99)] as p99
    FROM \`${process.env.GCP_PROJECT_ID}.${process.env.BIGQUERY_DATASET}.${process.env.BIGQUERY_TABLE}\`
    WHERE publish_time >= TIMESTAMP_SUB(CURRENT_TIMESTAMP(), INTERVAL ${days} DAY)
  `,

  tokenUsage: (days: number) => `
    SELECT
      DATE(publish_time) as date,
      SUM(CAST(JSON_EXTRACT_SCALAR(data, '$.tokens_input') AS INT64)) as inputTokens,
      SUM(CAST(JSON_EXTRACT_SCALAR(data, '$.tokens_output') AS INT64)) as outputTokens
    FROM \`${process.env.GCP_PROJECT_ID}.${process.env.BIGQUERY_DATASET}.${process.env.BIGQUERY_TABLE}\`
    WHERE publish_time >= TIMESTAMP_SUB(CURRENT_TIMESTAMP(), INTERVAL ${days} DAY)
    GROUP BY date
    ORDER BY date DESC
  `,
}

// Event name constants
export const eventNames = {
  // Session events
  SESSION_START: 'session_start',
  SESSION_END: 'session_end',
  USER_LOGIN: 'user_login',
  USER_LOGOUT: 'user_logout',

  // Scan events
  SCAN_INITIATED: 'scan_initiated',
  SCAN_COMPLETED: 'scan_completed',
  SCAN_FAILED: 'scan_failed',

  // Voice events
  VOICE_INPUT_STARTED: 'voice_input_started',
  VOICE_INPUT_COMPLETED: 'voice_input_completed',
  VOICE_INPUT_FAILED: 'voice_input_failed',

  // AI events
  GEMINI_REQUEST: 'gemini_request',
  GEMINI_RESPONSE: 'gemini_response',
  GEMINI_ERROR: 'gemini_error',

  // State events
  STATE_CHANGE: 'state_change',
  APP_RESUME: 'app_resume',
  APP_PAUSE: 'app_pause',

  // Error events
  ERROR: 'error',
  UNITY_ERROR: 'unity_error',
  API_ERROR: 'api_error',
  NETWORK_ERROR: 'network_error',

  // Video events
  VIDEO_CAPTURE_START: 'video_capture_start',
  VIDEO_CAPTURE_STOP: 'video_capture_stop',
  VIDEO_UPLOADED: 'video_uploaded',
}

// Helper function
function daysAgoISO(days: number): string {
  const date = new Date()
  date.setDate(date.getDate() - days)
  return date.toISOString()
}
