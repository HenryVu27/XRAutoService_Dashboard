"use client"

import { useState } from "react"
import { Header } from "@/components/layout/Header"
import { MetricCard } from "@/components/dashboard/MetricCard"
import { ChartCard } from "@/components/dashboard/ChartCard"
import { useAIPerformanceData } from "@/lib/hooks/useAnalytics"
import {
  AreaChart,
  BarChart,
  DonutChart,
  Card,
  Text,
} from "@tremor/react"
import { Zap, Clock, Mic, AlertTriangle, Check, X } from "lucide-react"
import { formatNumber } from "@/lib/utils"

export default function AIPerformancePage() {
  const [dateRange, setDateRange] = useState("7")
  const days = parseInt(dateRange, 10)
  const { data, isLoading, error, refresh } = useAIPerformanceData(days)

  // Extract metrics
  const stats = data?.totalStats || {}
  const percentiles = data?.latencyPercentiles || {}
  const voiceImpact = data?.voiceContextImpact || {}
  const dailyMetrics = data?.dailyMetrics || []
  const tokenUsage = data?.tokenUsageByModel || []

  // Calculate success/failure
  const successRate = (stats.successRate * 100).toFixed(1)
  const totalRequests = stats.totalRequests || 0
  const successfulRequests = Math.round(totalRequests * (stats.successRate || 0))
  const failedRequests = totalRequests - successfulRequests

  // Chart data
  const latencyOverTime = dailyMetrics.map((d: { date: string; avgLatencyMs: number }) => ({
    date: new Date(d.date).toLocaleDateString("en-US", { month: "short", day: "numeric" }),
    "Avg Latency (ms)": Math.round(d.avgLatencyMs || 0),
  })).reverse()

  const tokenData = dailyMetrics.map((d: { date: string; totalInputTokens: number; totalOutputTokens: number }) => ({
    date: new Date(d.date).toLocaleDateString("en-US", { month: "short", day: "numeric" }),
    "Input Tokens": d.totalInputTokens || 0,
    "Output Tokens": d.totalOutputTokens || 0,
  })).reverse()

  const successFailure = [
    { name: "Successful", value: successfulRequests },
    { name: "Failed", value: failedRequests },
  ]

  const voiceContextData = [
    { name: "With Voice", value: voiceImpact.withVoice || 0 },
    { name: "Without Voice", value: voiceImpact.withoutVoice || 0 },
  ]

  const modelUsageData = tokenUsage.map((m: { model: string; requestCount: number; inputTokens: number; outputTokens: number }) => ({
    model: m.model || "Unknown",
    Requests: m.requestCount,
    "Input Tokens": m.inputTokens,
    "Output Tokens": m.outputTokens,
  }))

  return (
    <div className="flex flex-col h-full">
      <Header
        title="AI Performance"
        subtitle="Gemini API quality and efficiency metrics"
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
            title="Total Requests"
            value={formatNumber(totalRequests)}
            subtitle={`${successRate}% success rate`}
            icon={<Zap className="h-4 w-4" />}
            isLoading={isLoading}
          />
          <MetricCard
            title="Avg Latency"
            value={`${Math.round(stats.avgLatencyMs || 0)}ms`}
            subtitle={`P95: ${Math.round(percentiles.p95 || 0)}ms`}
            icon={<Clock className="h-4 w-4" />}
            isLoading={isLoading}
          />
          <MetricCard
            title="Voice Context Rate"
            value={`${((voiceImpact.withVoice / (voiceImpact.withVoice + voiceImpact.withoutVoice || 1)) * 100).toFixed(0)}%`}
            subtitle={`${voiceImpact.withVoice || 0} with voice`}
            icon={<Mic className="h-4 w-4" />}
            isLoading={isLoading}
          />
          <MetricCard
            title="Priority Issues"
            value={stats.priorityIssues || 0}
            subtitle="Detected by AI"
            icon={<AlertTriangle className="h-4 w-4" />}
            isLoading={isLoading}
          />
        </div>

        {/* Latency Percentiles */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card className="p-4">
            <Text className="text-sm text-muted-foreground">P50 Latency</Text>
            <Text className="text-2xl font-bold">{Math.round(percentiles.p50 || 0)}ms</Text>
          </Card>
          <Card className="p-4">
            <Text className="text-sm text-muted-foreground">P90 Latency</Text>
            <Text className="text-2xl font-bold">{Math.round(percentiles.p90 || 0)}ms</Text>
          </Card>
          <Card className="p-4">
            <Text className="text-sm text-muted-foreground">P95 Latency</Text>
            <Text className="text-2xl font-bold">{Math.round(percentiles.p95 || 0)}ms</Text>
          </Card>
          <Card className="p-4">
            <Text className="text-sm text-muted-foreground">P99 Latency</Text>
            <Text className="text-2xl font-bold">{Math.round(percentiles.p99 || 0)}ms</Text>
          </Card>
        </div>

        {/* Charts Row 1 */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <ChartCard
            title="Response Latency Over Time"
            description="Average API response time"
            isLoading={isLoading}
          >
            <AreaChart
              className="h-72"
              data={latencyOverTime}
              index="date"
              categories={["Avg Latency (ms)"]}
              colors={["emerald"]}
              showAnimation
            />
          </ChartCard>

          <ChartCard
            title="Success vs Failure"
            description="Request outcome distribution"
            isLoading={isLoading}
          >
            <DonutChart
              className="h-72"
              data={successFailure}
              category="value"
              index="name"
              colors={["green", "red"]}
              showAnimation
            />
          </ChartCard>
        </div>

        {/* Charts Row 2 */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <ChartCard
            title="Token Usage Over Time"
            description="Input and output tokens by day"
            isLoading={isLoading}
          >
            <BarChart
              className="h-72"
              data={tokenData}
              index="date"
              categories={["Input Tokens", "Output Tokens"]}
              colors={["blue", "cyan"]}
              showAnimation
              stack
            />
          </ChartCard>

          <ChartCard
            title="Voice Context Impact"
            description="Requests with vs without voice context"
            isLoading={isLoading}
          >
            <DonutChart
              className="h-72"
              data={voiceContextData}
              category="value"
              index="name"
              colors={["violet", "slate"]}
              showAnimation
            />
          </ChartCard>
        </div>

        {/* Model Usage */}
        {modelUsageData.length > 0 && (
          <ChartCard
            title="Usage by Model"
            description="Request and token distribution across models"
            isLoading={isLoading}
          >
            <BarChart
              className="h-72"
              data={modelUsageData}
              index="model"
              categories={["Requests"]}
              colors={["blue"]}
              showAnimation
              layout="vertical"
            />
          </ChartCard>
        )}
      </div>
    </div>
  )
}
