import { NextRequest, NextResponse } from 'next/server'
import {
  queryLogs,
  getActiveDevices,
  getEventCounts,
  getScanEvents,
  getErrorEvents,
  getVoiceEvents,
  getSessionEvents,
  getDailyEventCounts,
  getEventsByDevice,
} from '@/lib/gcp/logging'

export const dynamic = 'force-dynamic'
export const revalidate = 300 // Cache for 5 minutes

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams
  const action = searchParams.get('action')
  const days = parseInt(searchParams.get('days') || '7', 10)
  const deviceId = searchParams.get('deviceId')
  const eventName = searchParams.get('eventName')

  try {
    let data: unknown

    switch (action) {
      case 'activeDevices':
        data = await getActiveDevices(days)
        break

      case 'eventCounts':
        const eventNames = searchParams.get('eventNames')?.split(',')
        data = await getEventCounts(days, eventNames)
        break

      case 'scans':
        data = await getScanEvents(days)
        break

      case 'errors':
        data = await getErrorEvents(days)
        break

      case 'voice':
        data = await getVoiceEvents(days)
        break

      case 'sessions':
        data = await getSessionEvents(days)
        break

      case 'dailyCounts':
        data = await getDailyEventCounts(days, eventName || undefined)
        break

      case 'byDevice':
        if (!deviceId) {
          return NextResponse.json(
            { error: 'deviceId is required' },
            { status: 400 }
          )
        }
        data = await getEventsByDevice(deviceId, days)
        break

      case 'raw':
        const filter = searchParams.get('filter') || ''
        const pageSize = parseInt(searchParams.get('pageSize') || '100', 10)
        data = await queryLogs({ filter, pageSize })
        break

      default:
        // Return aggregated overview data
        const [devices, counts, dailyScans, dailyErrors] = await Promise.all([
          getActiveDevices(days),
          getEventCounts(days),
          getDailyEventCounts(days, 'scan_initiated'),
          getDailyEventCounts(days),
        ])

        data = {
          activeDevices: devices.length,
          deviceIds: devices,
          eventCounts: counts,
          dailyActivity: dailyScans,
          dailyTotal: dailyErrors,
        }
    }

    return NextResponse.json({ success: true, data })
  } catch (error) {
    console.error('Cloud Logging API error:', error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    )
  }
}
