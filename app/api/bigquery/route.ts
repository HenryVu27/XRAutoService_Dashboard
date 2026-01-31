import { NextRequest, NextResponse } from 'next/server'
import {
  getAIMetricsByDay,
  getAIRequestDetails,
  getLatencyPercentiles,
  getVoiceContextImpact,
  getTokenUsageByModel,
  getTotalAIStats,
} from '@/lib/gcp/bigquery'

export const dynamic = 'force-dynamic'
export const revalidate = 300 // Cache for 5 minutes

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams
  const action = searchParams.get('action')
  const days = parseInt(searchParams.get('days') || '7', 10)
  const limit = parseInt(searchParams.get('limit') || '100', 10)

  try {
    let data: unknown

    switch (action) {
      case 'dailyMetrics':
        data = await getAIMetricsByDay(days)
        break

      case 'requestDetails':
        data = await getAIRequestDetails(days, limit)
        break

      case 'latencyPercentiles':
        data = await getLatencyPercentiles(days)
        break

      case 'voiceImpact':
        data = await getVoiceContextImpact(days)
        break

      case 'tokenUsage':
        data = await getTokenUsageByModel(days)
        break

      case 'totalStats':
        data = await getTotalAIStats(days)
        break

      default:
        // Return aggregated AI performance data
        const [metrics, stats, percentiles, voiceImpact, tokenUsage] =
          await Promise.all([
            getAIMetricsByDay(days),
            getTotalAIStats(days),
            getLatencyPercentiles(days),
            getVoiceContextImpact(days),
            getTokenUsageByModel(days),
          ])

        data = {
          dailyMetrics: metrics,
          totalStats: stats,
          latencyPercentiles: percentiles,
          voiceContextImpact: voiceImpact,
          tokenUsageByModel: tokenUsage,
        }
    }

    return NextResponse.json({ success: true, data })
  } catch (error) {
    console.error('BigQuery API error:', error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    )
  }
}
