"use client"

import useSWR from 'swr'

const fetcher = async (url: string) => {
  const res = await fetch(url)
  if (!res.ok) {
    throw new Error('Failed to fetch data')
  }
  const json = await res.json()
  if (!json.success) {
    throw new Error(json.error || 'API error')
  }
  return json.data
}

export function useLoggingData(action?: string, days: number = 7, params?: Record<string, string>) {
  const searchParams = new URLSearchParams({
    days: days.toString(),
    ...(action && { action }),
    ...params,
  })

  const { data, error, isLoading, mutate } = useSWR(
    `/api/logging?${searchParams.toString()}`,
    fetcher,
    {
      refreshInterval: 60000, // Refresh every minute
      revalidateOnFocus: false,
    }
  )

  return { data, error, isLoading, refresh: mutate }
}

export function useBigQueryData(action?: string, days: number = 7, params?: Record<string, string>) {
  const searchParams = new URLSearchParams({
    days: days.toString(),
    ...(action && { action }),
    ...params,
  })

  const { data, error, isLoading, mutate } = useSWR(
    `/api/bigquery?${searchParams.toString()}`,
    fetcher,
    {
      refreshInterval: 60000, // Refresh every minute
      revalidateOnFocus: false,
    }
  )

  return { data, error, isLoading, refresh: mutate }
}

export function useOverviewData(days: number = 7) {
  const logging = useLoggingData(undefined, days)
  const bigquery = useBigQueryData(undefined, days)

  return {
    logging: logging.data,
    bigquery: bigquery.data,
    isLoading: logging.isLoading || bigquery.isLoading,
    error: logging.error || bigquery.error,
    refresh: () => {
      logging.refresh()
      bigquery.refresh()
    },
  }
}

export function useDeviceData(days: number = 7) {
  const { data: loggingData, isLoading, error, refresh } = useLoggingData('raw', days, {
    pageSize: '10000',
  })

  // Process device data from logs
  const devices = processDeviceData(loggingData || [])

  return { devices, isLoading, error, refresh }
}

export function useSessionData(days: number = 7) {
  const { data, isLoading, error, refresh } = useLoggingData('sessions', days)

  // Process session data
  const sessions = processSessionData(data || [])

  return { sessions, isLoading, error, refresh }
}

export function useErrorData(days: number = 7) {
  const { data, isLoading, error, refresh } = useLoggingData('errors', days)

  // Process error data
  const errors = processErrorData(data || [])

  return { errors, isLoading, error, refresh }
}

export function useAIPerformanceData(days: number = 7) {
  const { data, isLoading, error, refresh } = useBigQueryData(undefined, days)

  return { data, isLoading, error, refresh }
}

// Helper functions to process raw data
function processDeviceData(logs: Array<{ jsonPayload: Record<string, unknown>; timestamp: string }>) {
  const deviceMap = new Map<string, {
    deviceId: string
    lastSeen: string
    totalScans: number
    errorCount: number
    users: Set<string>
  }>()

  for (const log of logs) {
    const deviceId = log.jsonPayload?.device_id as string
    if (!deviceId) continue

    const existing = deviceMap.get(deviceId) || {
      deviceId,
      lastSeen: log.timestamp,
      totalScans: 0,
      errorCount: 0,
      users: new Set<string>(),
    }

    // Update last seen
    if (new Date(log.timestamp) > new Date(existing.lastSeen)) {
      existing.lastSeen = log.timestamp
    }

    // Count scans
    if (log.jsonPayload?.event_name === 'scan_initiated') {
      existing.totalScans++
    }

    // Count errors
    const eventName = log.jsonPayload?.event_name as string
    if (eventName?.includes('error')) {
      existing.errorCount++
    }

    // Track users
    const userId = log.jsonPayload?.user_id as string
    if (userId) {
      existing.users.add(userId)
    }

    deviceMap.set(deviceId, existing)
  }

  return Array.from(deviceMap.values()).map((device) => ({
    deviceId: device.deviceId,
    lastSeen: device.lastSeen,
    totalScans: device.totalScans,
    errorCount: device.errorCount,
    errorRate: device.totalScans > 0 ? (device.errorCount / device.totalScans) * 100 : 0,
    usersLoggedIn: Array.from(device.users),
    isOnline: new Date().getTime() - new Date(device.lastSeen).getTime() < 3600000, // Online if seen in last hour
  }))
}

function processSessionData(logs: Array<{ jsonPayload: Record<string, unknown>; timestamp: string }>) {
  const sessionMap = new Map<string, {
    sessionId: string
    userId: string
    deviceId: string
    startTime: string
    endTime?: string
    scanCount: number
    voiceInputCount: number
    vehicleTypes: Set<string>
  }>()

  for (const log of logs) {
    const sessionId = log.jsonPayload?.session_id as string
    if (!sessionId) continue

    const existing = sessionMap.get(sessionId) || {
      sessionId,
      userId: log.jsonPayload?.user_id as string || 'Unknown',
      deviceId: log.jsonPayload?.device_id as string || 'Unknown',
      startTime: log.timestamp,
      scanCount: 0,
      voiceInputCount: 0,
      vehicleTypes: new Set<string>(),
    }

    const eventName = log.jsonPayload?.event_name as string
    if (eventName === 'session_start') {
      existing.startTime = log.timestamp
    } else if (eventName === 'session_end') {
      existing.endTime = log.timestamp
    }

    sessionMap.set(sessionId, existing)
  }

  return Array.from(sessionMap.values())
    .map((session) => ({
      ...session,
      vehicleTypes: Array.from(session.vehicleTypes),
      duration: session.endTime
        ? new Date(session.endTime).getTime() - new Date(session.startTime).getTime()
        : undefined,
    }))
    .sort((a, b) => new Date(b.startTime).getTime() - new Date(a.startTime).getTime())
}

function processErrorData(logs: Array<{ jsonPayload: Record<string, unknown>; timestamp: string }>) {
  return logs.map((log, index) => ({
    id: `error-${index}`,
    timestamp: log.timestamp,
    type: (log.jsonPayload?.event_name as string) || 'error',
    message: (log.jsonPayload?.error_message as string) || (log.jsonPayload?.message as string) || 'Unknown error',
    deviceId: (log.jsonPayload?.device_id as string) || 'Unknown',
    severity: determineSeverity(log.jsonPayload?.event_name as string),
    stackTrace: log.jsonPayload?.stack_trace as string,
  }))
}

function determineSeverity(eventName: string): 'error' | 'warning' | 'info' {
  if (eventName?.includes('error')) return 'error'
  if (eventName?.includes('warning')) return 'warning'
  return 'info'
}
