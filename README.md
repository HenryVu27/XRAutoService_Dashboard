# XRAutoService Analytics Dashboard

A modern, interactive analytics dashboard for XRAutoService that visualizes device usage, technician productivity, AI performance, and operational insights from GCP Cloud Logging and BigQuery data.

## Tech Stack

- **Framework:** Next.js 14 (App Router)
- **UI Library:** shadcn/ui + Tailwind CSS
- **Charts:** Tremor
- **Icons:** Lucide React
- **Data Fetching:** SWR
- **Backend:** GCP Cloud Logging & BigQuery

## Features

- **Overview Dashboard** - Executive summary with key metrics at a glance
- **Device Analytics** - Per-device utilization, error rates, and user patterns
- **Session Analytics** - Productivity tracking, duration analysis, workflow patterns
- **AI Performance** - Gemini API metrics, latency percentiles, token usage
- **Error Tracking** - Error timeline, severity filtering, cluster detection

## Getting Started

### Prerequisites

- Node.js 18+
- GCP Service Account with access to Cloud Logging and BigQuery
- The `ai-models-cabinvoker.json` service account file

### Installation

1. Clone the repository:
```bash
git clone git@github.com:HenryVu27/XRAutoService_Dashboard.git
cd XRAutoService_Dashboard
```

2. Install dependencies:
```bash
npm install
```

3. Set up credentials:
```bash
# Create credentials directory
mkdir -p credentials

# Copy your service account file
cp /path/to/ai-models-cabinvoker.json ./credentials/
```

4. Configure environment:
```bash
# .env.local is already configured, but verify these values:
GOOGLE_APPLICATION_CREDENTIALS=./credentials/ai-models-cabinvoker.json
GCP_PROJECT_ID=ai-models-481415
LOG_NAME=xrautoservice-app
BIGQUERY_DATASET=exr_genai
BIGQUERY_TABLE=audit_logs
```

5. Run the development server:
```bash
npm run dev
```

6. Open [http://localhost:3000](http://localhost:3000) in your browser.

## Project Structure

```
XRAutoService_Dashboard/
├── app/                    # Next.js App Router pages
│   ├── api/                # API routes for GCP data
│   │   ├── logging/        # Cloud Logging queries
│   │   ├── bigquery/       # BigQuery queries
│   │   └── health/         # Health check endpoint
│   ├── devices/            # Device analytics page
│   ├── sessions/           # Session analytics page
│   ├── ai-performance/     # AI metrics page
│   ├── errors/             # Error tracking page
│   ├── layout.tsx          # Root layout
│   └── page.tsx            # Overview dashboard
├── components/
│   ├── ui/                 # shadcn/ui components
│   ├── dashboard/          # Dashboard-specific components
│   ├── layout/             # Sidebar, Header
│   └── providers/          # Theme provider
├── lib/
│   ├── gcp/                # GCP client libraries
│   │   ├── logging.ts      # Cloud Logging queries
│   │   ├── bigquery.ts     # BigQuery queries
│   │   └── queries.ts      # Pre-built query templates
│   ├── hooks/              # React hooks for data fetching
│   └── utils.ts            # Utility functions
├── credentials/            # Service account (gitignored)
└── public/
```

## API Endpoints

### `/api/logging`
Query Cloud Logging data:
- `?action=activeDevices&days=7` - Get active device IDs
- `?action=eventCounts&days=7` - Get event counts by type
- `?action=scans&days=7` - Get scan events
- `?action=errors&days=7` - Get error events
- `?action=sessions&days=7` - Get session events
- `?action=dailyCounts&days=7&eventName=scan_initiated` - Get daily counts

### `/api/bigquery`
Query BigQuery data:
- `?action=dailyMetrics&days=7` - Get daily AI metrics
- `?action=requestDetails&days=7&limit=100` - Get request details
- `?action=latencyPercentiles&days=7` - Get latency percentiles
- `?action=voiceImpact&days=7` - Get voice context impact
- `?action=tokenUsage&days=7` - Get token usage by model

### `/api/health`
Health check for GCP connections.

## Configuration

### Date Range
All dashboard pages support configurable date ranges:
- Last 24 hours
- Last 7 days (default)
- Last 14 days
- Last 30 days

### Theme
Toggle between light and dark mode using the sun/moon button in the header.

### Auto-Refresh
Data automatically refreshes every 60 seconds. Manual refresh available via the refresh button.

## Development

```bash
# Start development server
npm run dev

# Build for production
npm run build

# Start production server
npm start

# Run linting
npm run lint
```

## Deployment

### Vercel (Recommended)
1. Push to GitHub
2. Import project in Vercel
3. Add environment variables in Vercel dashboard
4. Deploy

### Cloud Run
```bash
# Build container
docker build -t xrautoservice-dashboard .

# Push to Container Registry
docker tag xrautoservice-dashboard gcr.io/ai-models-481415/xrautoservice-dashboard
docker push gcr.io/ai-models-481415/xrautoservice-dashboard

# Deploy to Cloud Run
gcloud run deploy xrautoservice-dashboard \
  --image gcr.io/ai-models-481415/xrautoservice-dashboard \
  --platform managed \
  --region us-central1
```

## Security Notes

- Service account credentials are gitignored and should never be committed
- API routes are server-side only, credentials are not exposed to the client
- Consider adding authentication for production deployments

## License

Proprietary - eXReality AI
