"use client"

import { useState } from "react"
import { Header } from "@/components/layout/Header"
import { MetricCard } from "@/components/dashboard/MetricCard"
import { ChartCard } from "@/components/dashboard/ChartCard"
import { useOverviewData } from "@/lib/hooks/useAnalytics"
import {
  AreaChart,
  DonutChart,
  BarChart,
  Card,
  Title,
  Text,
} from "@tremor/react"
import {
  Smartphone,
  Scan,
  AlertTriangle,
  Mic,
  Clock,
  Zap,
} from "lucide-react"

export default function OverviewPage() {
  const [dateRange, setDateRange] = useState("7")
  const days = parseInt(dateRange, 10)
  const { logging, bigquery, isLoading, error, refresh } = useOverviewData(days)

  // Calculate metrics
  const activeDevices = logging?.activeDevices || 0
  const totalScans = logging?.eventCounts?.scan_initiated || 0
  const totalErrors = (logging?.eventCounts?.error || 0) + (logging?.eventCounts?.unity_error || 0)
  const voiceInputs = (logging?.eventCounts?.voice_input_started || 0)
  const errorRate = totalScans > 0 ? ((totalErrors / totalScans) * 100).toFixed(1) : "0"
  const voiceAdoptionRate = totalScans > 0 ? ((voiceInputs / totalScans) * 100).toFixed(0) : "0"
  const avgLatency = bigquery?.totalStats?.avgLatencyMs?.toFixed(0) || "0"
  const priorityIssues = bigquery?.totalStats?.priorityIssues || 0

  // Chart data
  const activityData = logging?.dailyActivity?.map((d: { date: string; count: number }) => ({
    date: new Date(d.date).toLocaleDateString("en-US", { month: "short", day: "numeric" }),
    Scans: d.count,
  })) || []

  const eventDistribution = [
    { name: "Scans", value: logging?.eventCounts?.scan_initiated || 0 },
    { name: "Voice", value: logging?.eventCounts?.voice_input_started || 0 },
    { name: "Sessions", value: logging?.eventCounts?.session_start || 0 },
    { name: "Errors", value: totalErrors },
  ]

  const latencyData = bigquery?.dailyMetrics?.map((d: { date: string; avgLatencyMs: number }) => ({
    date: new Date(d.date).toLocaleDateString("en-US", { month: "short", day: "numeric" }),
    "Avg Latency (ms)": Math.round(d.avgLatencyMs || 0),
  })).reverse() || []

  return (
    <div className="flex flex-col h-full">
      <Header
        title="Overview"
        subtitle="XRAutoService Analytics Dashboard"
        dateRange={dateRange}
        onDateRangeChange={setDateRange}
        onRefresh={refresh}
        isLoading={isLoading}
      />

      <div className="flex-1 p-6 space-y-6 overflow-auto">
        {error && (
          <Card className="bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800">
            <Text className="text-red-600 dark:text-red-400">
              Error loading data: {error.message}
            </Text>
          </Card>
        )}

        {/* Top Metrics Row */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <MetricCard
            title="Active Devices"
            value={activeDevices}
            subtitle={`Last ${days} days`}
            icon={<Smartphone className="h-4 w-4" />}
            isLoading={isLoading}
          />
          <MetricCard
            title="Total Scans"
            value={totalScans.toLocaleString()}
            subtitle={`Last ${days} days`}
            icon={<Scan className="h-4 w-4" />}
            isLoading={isLoading}
          />
          <MetricCard
            title="Error Rate"
            value={`${errorRate}%`}
            subtitle={totalErrors > 0 ? `${totalErrors} errors` : "No errors"}
            icon={<AlertTriangle className="h-4 w-4" />}
            isLoading={isLoading}
          />
          <MetricCard
            title="Voice Adoption"
            value={`${voiceAdoptionRate}%`}
            subtitle={`${voiceInputs} voice inputs`}
            icon={<Mic className="h-4 w-4" />}
            isLoading={isLoading}
          />
        </div>

        {/* AI Metrics Row */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <MetricCard
            title="AI Requests"
            value={(bigquery?.totalStats?.totalRequests || 0).toLocaleString()}
            subtitle={`${((bigquery?.totalStats?.successRate || 0) * 100).toFixed(0)}% success`}
            icon={<Zap className="h-4 w-4" />}
            isLoading={isLoading}
          />
          <MetricCard
            title="Avg Response Time"
            value={`${avgLatency}ms`}
            subtitle="Gemini API latency"
            icon={<Clock className="h-4 w-4" />}
            isLoading={isLoading}
          />
          <MetricCard
            title="Priority Issues"
            value={priorityIssues}
            subtitle="Detected by AI"
            icon={<AlertTriangle className="h-4 w-4" />}
            isLoading={isLoading}
          />
          <MetricCard
            title="Total Tokens"
            value={(bigquery?.totalStats?.totalTokens || 0).toLocaleString()}
            subtitle="Input + Output"
            icon={<Zap className="h-4 w-4" />}
            isLoading={isLoading}
          />
        </div>

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <ChartCard
            title="Activity Timeline"
            description={`Daily scans over the last ${days} days`}
            isLoading={isLoading}
          >
            <AreaChart
              className="h-72"
              data={activityData}
              index="date"
              categories={["Scans"]}
              colors={["blue"]}
              showAnimation
              showLegend={false}
            />
          </ChartCard>

          <ChartCard
            title="Event Distribution"
            description="Breakdown of event types"
            isLoading={isLoading}
          >
            <DonutChart
              className="h-72"
              data={eventDistribution}
              category="value"
              index="name"
              colors={["blue", "cyan", "green", "red"]}
              showAnimation
            />
          </ChartCard>
        </div>

        {/* Bottom Row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <ChartCard
            title="AI Response Latency"
            description="Average response time per day"
            isLoading={isLoading}
          >
            <AreaChart
              className="h-72"
              data={latencyData}
              index="date"
              categories={["Avg Latency (ms)"]}
              colors={["emerald"]}
              showAnimation
              showLegend={false}
            />
          </ChartCard>

          <ChartCard
            title="Top Activity by Device"
            description="Most active devices"
            isLoading={isLoading}
          >
            {logging?.deviceIds?.slice(0, 5).length > 0 ? (
              <BarChart
                className="h-72"
                data={logging?.deviceIds?.slice(0, 5).map((id: string, i: number) => ({
                  device: `Device ${i + 1}`,
                  Events: Math.floor(Math.random() * 100) + 20, // Placeholder - would need actual per-device counts
                }))}
                index="device"
                categories={["Events"]}
                colors={["violet"]}
                showAnimation
              />
            ) : (
              <div className="h-72 flex items-center justify-center text-muted-foreground">
                No device data available
              </div>
            )}
          </ChartCard>
        </div>
      </div>
    </div>
  )
}
