import { Logging } from '@google-cloud/logging'

const projectId = process.env.GCP_PROJECT_ID || 'ai-models-481415'
const logName = process.env.LOG_NAME || 'xrautoservice-app'

let loggingClient: Logging | null = null

function getLoggingClient(): Logging {
  if (!loggingClient) {
    loggingClient = new Logging({
      projectId,
      keyFilename: process.env.GOOGLE_APPLICATION_CREDENTIALS,
    })
  }
  return loggingClient
}

export interface LogEntry {
  timestamp: string
  severity: string
  jsonPayload: Record<string, unknown>
  labels?: Record<string, string>
}

export interface QueryOptions {
  filter?: string
  orderBy?: string
  pageSize?: number
  pageToken?: string
}

export async function queryLogs(options: QueryOptions = {}): Promise<LogEntry[]> {
  const logging = getLoggingClient()

  const baseFilter = `logName="projects/${projectId}/logs/${logName}"`
  const filter = options.filter
    ? `${baseFilter} AND ${options.filter}`
    : baseFilter

  const [entries] = await logging.getEntries({
    filter,
    orderBy: options.orderBy || 'timestamp desc',
    pageSize: options.pageSize || 1000,
    pageToken: options.pageToken,
  })

  return entries.map((entry) => ({
    timestamp: entry.metadata.timestamp as string,
    severity: entry.metadata.severity as string,
    jsonPayload: entry.data as Record<string, unknown>,
    labels: entry.metadata.labels as Record<string, string>,
  }))
}

export async function getActiveDevices(days: number = 7): Promise<string[]> {
  const startTime = new Date()
  startTime.setDate(startTime.getDate() - days)

  const entries = await queryLogs({
    filter: `timestamp >= "${startTime.toISOString()}"`,
    pageSize: 10000,
  })

  const deviceIds = new Set<string>()
  for (const entry of entries) {
    const deviceId = entry.jsonPayload?.device_id as string
    if (deviceId) {
      deviceIds.add(deviceId)
    }
  }

  return Array.from(deviceIds)
}

export async function getEventCounts(
  days: number = 7,
  eventNames?: string[]
): Promise<Record<string, number>> {
  const startTime = new Date()
  startTime.setDate(startTime.getDate() - days)

  let filter = `timestamp >= "${startTime.toISOString()}"`
  if (eventNames && eventNames.length > 0) {
    const eventFilter = eventNames
      .map((name) => `jsonPayload.event_name="${name}"`)
      .join(' OR ')
    filter += ` AND (${eventFilter})`
  }

  const entries = await queryLogs({
    filter,
    pageSize: 10000,
  })

  const counts: Record<string, number> = {}
  for (const entry of entries) {
    const eventName = entry.jsonPayload?.event_name as string
    if (eventName) {
      counts[eventName] = (counts[eventName] || 0) + 1
    }
  }

  return counts
}

export async function getScanEvents(days: number = 7): Promise<LogEntry[]> {
  const startTime = new Date()
  startTime.setDate(startTime.getDate() - days)

  return queryLogs({
    filter: `timestamp >= "${startTime.toISOString()}" AND jsonPayload.event_name="scan_initiated"`,
    pageSize: 5000,
  })
}

export async function getErrorEvents(days: number = 7): Promise<LogEntry[]> {
  const startTime = new Date()
  startTime.setDate(startTime.getDate() - days)

  return queryLogs({
    filter: `timestamp >= "${startTime.toISOString()}" AND (jsonPayload.event_name=~"error" OR jsonPayload.event_name="unity_error")`,
    pageSize: 5000,
  })
}

export async function getVoiceEvents(days: number = 7): Promise<LogEntry[]> {
  const startTime = new Date()
  startTime.setDate(startTime.getDate() - days)

  return queryLogs({
    filter: `timestamp >= "${startTime.toISOString()}" AND (jsonPayload.event_name="voice_input_started" OR jsonPayload.event_name="voice_input_completed")`,
    pageSize: 5000,
  })
}

export async function getSessionEvents(days: number = 7): Promise<LogEntry[]> {
  const startTime = new Date()
  startTime.setDate(startTime.getDate() - days)

  return queryLogs({
    filter: `timestamp >= "${startTime.toISOString()}" AND (jsonPayload.event_name="session_start" OR jsonPayload.event_name="session_end")`,
    pageSize: 5000,
  })
}

export async function getEventsByDevice(
  deviceId: string,
  days: number = 7
): Promise<LogEntry[]> {
  const startTime = new Date()
  startTime.setDate(startTime.getDate() - days)

  return queryLogs({
    filter: `timestamp >= "${startTime.toISOString()}" AND jsonPayload.device_id="${deviceId}"`,
    pageSize: 5000,
  })
}

export async function getDailyEventCounts(
  days: number = 7,
  eventName?: string
): Promise<{ date: string; count: number }[]> {
  const startTime = new Date()
  startTime.setDate(startTime.getDate() - days)

  let filter = `timestamp >= "${startTime.toISOString()}"`
  if (eventName) {
    filter += ` AND jsonPayload.event_name="${eventName}"`
  }

  const entries = await queryLogs({
    filter,
    pageSize: 10000,
  })

  const dailyCounts: Record<string, number> = {}
  for (const entry of entries) {
    const date = new Date(entry.timestamp).toISOString().split('T')[0]
    dailyCounts[date] = (dailyCounts[date] || 0) + 1
  }

  // Fill in missing days with 0
  const result: { date: string; count: number }[] = []
  const current = new Date(startTime)
  const end = new Date()

  while (current <= end) {
    const dateStr = current.toISOString().split('T')[0]
    result.push({
      date: dateStr,
      count: dailyCounts[dateStr] || 0,
    })
    current.setDate(current.getDate() + 1)
  }

  return result
}
