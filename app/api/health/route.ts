import { NextResponse } from 'next/server'
import { Logging } from '@google-cloud/logging'
import { BigQuery } from '@google-cloud/bigquery'

export const dynamic = 'force-dynamic'

export async function GET() {
  const status = {
    status: 'healthy',
    timestamp: new Date().toISOString(),
    services: {
      cloudLogging: 'unknown',
      bigQuery: 'unknown',
    },
  }

  try {
    // Test Cloud Logging connection
    const logging = new Logging({
      projectId: process.env.GCP_PROJECT_ID,
      keyFilename: process.env.GOOGLE_APPLICATION_CREDENTIALS,
    })
    await logging.getEntries({ pageSize: 1 })
    status.services.cloudLogging = 'connected'
  } catch (error) {
    status.services.cloudLogging = `error: ${error instanceof Error ? error.message : 'unknown'}`
    status.status = 'degraded'
  }

  try {
    // Test BigQuery connection
    const bigquery = new BigQuery({
      projectId: process.env.GCP_PROJECT_ID,
      keyFilename: process.env.GOOGLE_APPLICATION_CREDENTIALS,
    })
    await bigquery.query({ query: 'SELECT 1', location: 'US' })
    status.services.bigQuery = 'connected'
  } catch (error) {
    status.services.bigQuery = `error: ${error instanceof Error ? error.message : 'unknown'}`
    status.status = 'degraded'
  }

  const httpStatus = status.status === 'healthy' ? 200 : 503
  return NextResponse.json(status, { status: httpStatus })
}
