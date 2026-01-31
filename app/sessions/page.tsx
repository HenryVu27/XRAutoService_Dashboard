"use client"

import { useState } from "react"
import { Header } from "@/components/layout/Header"
import { MetricCard } from "@/components/dashboard/MetricCard"
import { ChartCard } from "@/components/dashboard/ChartCard"
import { SessionTimeline } from "@/components/dashboard/SessionTimeline"
import { useSessionData, useLoggingData } from "@/lib/hooks/useAnalytics"
import { BarChart, DonutChart, Card, Text } from "@tremor/react"
import { Clock, Scan, Mic, Users } from "lucide-react"
import { formatDuration } from "@/lib/utils"

export default function SessionsPage() {
  const [dateRange, setDateRange] = useState("7")
  const days = parseInt(dateRange, 10)
  const { sessions, isLoading, error, refresh } = useSessionData(days)
  const { data: loggingData } = useLoggingData(undefined, days)

  // Calculate metrics
  const totalSessions = sessions.length
  const completedSessions = sessions.filter((s) => s.endTime).length
  const activeSessions = sessions.filter((s) => !s.endTime).length

  const durations = sessions
    .filter((s) => s.duration)
    .map((s) => s.duration as number)
  const avgDuration = durations.length > 0
    ? durations.reduce((a, b) => a + b, 0) / durations.length
    : 0

  const totalScans = sessions.reduce((sum, s) => sum + s.scanCount, 0)
  const totalVoice = sessions.reduce((sum, s) => sum + s.voiceInputCount, 0)
  const avgScansPerSession = totalSessions > 0 ? (totalScans / totalSessions).toFixed(1) : "0"

  // Chart data - Session duration distribution
  const durationBuckets = [
    { name: "< 5 min", value: durations.filter((d) => d < 300000).length },
    { name: "5-15 min", value: durations.filter((d) => d >= 300000 && d < 900000).length },
    { name: "15-30 min", value: durations.filter((d) => d >= 900000 && d < 1800000).length },
    { name: "30-60 min", value: durations.filter((d) => d >= 1800000 && d < 3600000).length },
    { name: "> 60 min", value: durations.filter((d) => d >= 3600000).length },
  ]

  // Scans per session distribution
  const scansDistribution = [
    { name: "0 scans", value: sessions.filter((s) => s.scanCount === 0).length },
    { name: "1-5 scans", value: sessions.filter((s) => s.scanCount >= 1 && s.scanCount <= 5).length },
    { name: "6-10 scans", value: sessions.filter((s) => s.scanCount >= 6 && s.scanCount <= 10).length },
    { name: "11-20 scans", value: sessions.filter((s) => s.scanCount >= 11 && s.scanCount <= 20).length },
    { name: "> 20 scans", value: sessions.filter((s) => s.scanCount > 20).length },
  ]

  // Unique users
  const uniqueUsers = new Set(sessions.map((s) => s.userId)).size

  return (
    <div className="flex flex-col h-full">
      <Header
        title="Session Analytics"
        subtitle="Productivity and workflow patterns"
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

        {/* Metrics Row */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <MetricCard
            title="Total Sessions"
            value={totalSessions}
            subtitle={`${activeSessions} active, ${completedSessions} completed`}
            icon={<Clock className="h-4 w-4" />}
            isLoading={isLoading}
          />
          <MetricCard
            title="Avg Duration"
            value={formatDuration(avgDuration)}
            subtitle="Per session"
            icon={<Clock className="h-4 w-4" />}
            isLoading={isLoading}
          />
          <MetricCard
            title="Avg Scans/Session"
            value={avgScansPerSession}
            subtitle={`${totalScans.toLocaleString()} total scans`}
            icon={<Scan className="h-4 w-4" />}
            isLoading={isLoading}
          />
          <MetricCard
            title="Unique Users"
            value={uniqueUsers}
            subtitle={`${totalVoice} voice inputs`}
            icon={<Users className="h-4 w-4" />}
            isLoading={isLoading}
          />
        </div>

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <ChartCard
            title="Session Duration Distribution"
            description="How long technicians spend in VR"
            isLoading={isLoading}
          >
            <BarChart
              className="h-72"
              data={durationBuckets}
              index="name"
              categories={["value"]}
              colors={["blue"]}
              showAnimation
              yAxisWidth={48}
            />
          </ChartCard>

          <ChartCard
            title="Scans per Session"
            description="Productivity distribution"
            isLoading={isLoading}
          >
            <DonutChart
              className="h-72"
              data={scansDistribution}
              category="value"
              index="name"
              colors={["slate", "blue", "cyan", "emerald", "green"]}
              showAnimation
            />
          </ChartCard>
        </div>

        {/* Session Timeline */}
        <ChartCard
          title="Recent Sessions"
          description="Timeline of recent work sessions"
          isLoading={isLoading}
        >
          <SessionTimeline sessions={sessions.slice(0, 10)} isLoading={isLoading} />
        </ChartCard>
      </div>
    </div>
  )
}
