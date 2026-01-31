"use client"

import { useState, useMemo } from "react"
import { Header } from "@/components/layout/Header"
import { MetricCard } from "@/components/dashboard/MetricCard"
import { ChartCard } from "@/components/dashboard/ChartCard"
import { ErrorList } from "@/components/dashboard/ErrorList"
import { useErrorData, useLoggingData } from "@/lib/hooks/useAnalytics"
import { AreaChart, DonutChart, Card, Text } from "@tremor/react"
import { AlertTriangle, AlertCircle, Activity, Smartphone } from "lucide-react"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

export default function ErrorsPage() {
  const [dateRange, setDateRange] = useState("7")
  const [severityFilter, setSeverityFilter] = useState("all")
  const [typeFilter, setTypeFilter] = useState("all")
  const days = parseInt(dateRange, 10)
  const { errors, isLoading, error, refresh } = useErrorData(days)

  // Calculate metrics
  const totalErrors = errors.length
  const criticalErrors = errors.filter((e) => e.severity === "error").length
  const warnings = errors.filter((e) => e.severity === "warning").length
  const affectedDevices = new Set(errors.map((e) => e.deviceId)).size

  // Error types
  const errorTypes = useMemo(() => {
    const types: Record<string, number> = {}
    errors.forEach((e) => {
      types[e.type] = (types[e.type] || 0) + 1
    })
    return Object.entries(types)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
  }, [errors])

  // Errors over time (group by hour)
  const errorsOverTime = useMemo(() => {
    const grouped: Record<string, number> = {}
    errors.forEach((e) => {
      const date = new Date(e.timestamp)
      const key = date.toLocaleDateString("en-US", { month: "short", day: "numeric" })
      grouped[key] = (grouped[key] || 0) + 1
    })
    return Object.entries(grouped).map(([date, count]) => ({ date, Errors: count }))
  }, [errors])

  // Severity distribution
  const severityDistribution = [
    { name: "Errors", value: criticalErrors },
    { name: "Warnings", value: warnings },
    { name: "Info", value: errors.filter((e) => e.severity === "info").length },
  ]

  // Get unique error types for filter
  const uniqueTypes = Array.from(new Set(errors.map((e) => e.type)))

  // Filter errors
  const filteredErrors = errors.filter((e) => {
    if (severityFilter !== "all" && e.severity !== severityFilter) return false
    if (typeFilter !== "all" && e.type !== typeFilter) return false
    return true
  })

  // Detect error clusters (3+ errors within 1 minute)
  const clusters = useMemo(() => {
    const sortedErrors = [...errors].sort(
      (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
    )
    const clusters: Array<{ start: string; count: number; deviceId: string }> = []

    for (let i = 0; i < sortedErrors.length; i++) {
      const currentTime = new Date(sortedErrors[i].timestamp).getTime()
      let clusterCount = 1
      let j = i + 1

      while (
        j < sortedErrors.length &&
        new Date(sortedErrors[j].timestamp).getTime() - currentTime < 60000
      ) {
        clusterCount++
        j++
      }

      if (clusterCount >= 3) {
        clusters.push({
          start: sortedErrors[i].timestamp,
          count: clusterCount,
          deviceId: sortedErrors[i].deviceId,
        })
        i = j - 1 // Skip to end of cluster
      }
    }

    return clusters
  }, [errors])

  return (
    <div className="flex flex-col h-full">
      <Header
        title="Error Tracking"
        subtitle="Debug and quality monitoring"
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
            title="Total Errors"
            value={totalErrors}
            subtitle={`Last ${days} days`}
            icon={<AlertTriangle className="h-4 w-4" />}
            isLoading={isLoading}
          />
          <MetricCard
            title="Critical Errors"
            value={criticalErrors}
            subtitle={`${warnings} warnings`}
            icon={<AlertCircle className="h-4 w-4" />}
            isLoading={isLoading}
          />
          <MetricCard
            title="Error Clusters"
            value={clusters.length}
            subtitle="3+ errors in 1 min"
            icon={<Activity className="h-4 w-4" />}
            isLoading={isLoading}
          />
          <MetricCard
            title="Affected Devices"
            value={affectedDevices}
            subtitle="With errors"
            icon={<Smartphone className="h-4 w-4" />}
            isLoading={isLoading}
          />
        </div>

        {/* Error Clusters Alert */}
        {clusters.length > 0 && (
          <Card className="bg-yellow-50 dark:bg-yellow-900/20 border-yellow-200 dark:border-yellow-800 p-4">
            <div className="flex items-center gap-2 mb-2">
              <AlertTriangle className="h-5 w-5 text-yellow-600" />
              <Text className="font-semibold text-yellow-800 dark:text-yellow-200">
                Error Clusters Detected
              </Text>
            </div>
            <div className="space-y-1">
              {clusters.slice(0, 3).map((cluster, i) => (
                <Text key={i} className="text-sm text-yellow-700 dark:text-yellow-300">
                  {cluster.count} errors at{" "}
                  {new Date(cluster.start).toLocaleString()} on device{" "}
                  {cluster.deviceId.slice(0, 12)}...
                </Text>
              ))}
              {clusters.length > 3 && (
                <Text className="text-sm text-yellow-600">
                  ...and {clusters.length - 3} more clusters
                </Text>
              )}
            </div>
          </Card>
        )}

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <ChartCard
            title="Errors Over Time"
            description="Daily error count"
            isLoading={isLoading}
          >
            <AreaChart
              className="h-72"
              data={errorsOverTime}
              index="date"
              categories={["Errors"]}
              colors={["red"]}
              showAnimation
            />
          </ChartCard>

          <ChartCard
            title="Severity Distribution"
            description="Errors by severity level"
            isLoading={isLoading}
          >
            <DonutChart
              className="h-72"
              data={severityDistribution}
              category="value"
              index="name"
              colors={["red", "yellow", "blue"]}
              showAnimation
            />
          </ChartCard>
        </div>

        {/* Error Type Distribution */}
        <ChartCard
          title="Error Types"
          description="Most common error categories"
          isLoading={isLoading}
        >
          <DonutChart
            className="h-64"
            data={errorTypes.slice(0, 6)}
            category="value"
            index="name"
            colors={["red", "orange", "amber", "yellow", "lime", "green"]}
            showAnimation
          />
        </ChartCard>

        {/* Error List with Filters */}
        <ChartCard
          title="Error Log"
          description={`${filteredErrors.length} errors`}
          isLoading={isLoading}
          action={
            <div className="flex gap-2">
              <Select value={severityFilter} onValueChange={setSeverityFilter}>
                <SelectTrigger className="w-32">
                  <SelectValue placeholder="Severity" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Severity</SelectItem>
                  <SelectItem value="error">Errors</SelectItem>
                  <SelectItem value="warning">Warnings</SelectItem>
                  <SelectItem value="info">Info</SelectItem>
                </SelectContent>
              </Select>
              <Select value={typeFilter} onValueChange={setTypeFilter}>
                <SelectTrigger className="w-40">
                  <SelectValue placeholder="Type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Types</SelectItem>
                  {uniqueTypes.map((type) => (
                    <SelectItem key={type} value={type}>
                      {type}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          }
        >
          <ErrorList errors={filteredErrors} isLoading={isLoading} />
        </ChartCard>
      </div>
    </div>
  )
}
