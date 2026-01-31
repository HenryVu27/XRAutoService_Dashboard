"use client"

import { useState } from "react"
import { Header } from "@/components/layout/Header"
import { MetricCard } from "@/components/dashboard/MetricCard"
import { ChartCard } from "@/components/dashboard/ChartCard"
import { DeviceTable } from "@/components/dashboard/DeviceTable"
import { useDeviceData, useLoggingData } from "@/lib/hooks/useAnalytics"
import { BarChart, DonutChart, Card, Text } from "@tremor/react"
import { Smartphone, Activity, AlertTriangle, Users } from "lucide-react"

export default function DevicesPage() {
  const [dateRange, setDateRange] = useState("7")
  const days = parseInt(dateRange, 10)
  const { devices, isLoading, error, refresh } = useDeviceData(days)
  const { data: loggingData } = useLoggingData(undefined, days)

  // Calculate metrics
  const totalDevices = devices.length
  const onlineDevices = devices.filter((d) => d.isOnline).length
  const totalScans = devices.reduce((sum, d) => sum + d.totalScans, 0)
  const avgScansPerDevice = totalDevices > 0 ? (totalScans / totalDevices).toFixed(1) : "0"
  const devicesWithErrors = devices.filter((d) => d.errorRate > 0).length

  // Chart data
  const scansPerDevice = devices
    .sort((a, b) => b.totalScans - a.totalScans)
    .slice(0, 10)
    .map((d, i) => ({
      device: `Device ${i + 1}`,
      Scans: d.totalScans,
    }))

  const errorRateDistribution = [
    { name: "< 1%", value: devices.filter((d) => d.errorRate < 1).length },
    { name: "1-3%", value: devices.filter((d) => d.errorRate >= 1 && d.errorRate < 3).length },
    { name: "3-5%", value: devices.filter((d) => d.errorRate >= 3 && d.errorRate < 5).length },
    { name: "> 5%", value: devices.filter((d) => d.errorRate >= 5).length },
  ]

  const usersPerDevice = devices.map((d) => d.usersLoggedIn.length)
  const userDistribution = [
    { name: "Single user", value: usersPerDevice.filter((u) => u === 1).length },
    { name: "2-3 users", value: usersPerDevice.filter((u) => u >= 2 && u <= 3).length },
    { name: "4+ users", value: usersPerDevice.filter((u) => u >= 4).length },
  ]

  return (
    <div className="flex flex-col h-full">
      <Header
        title="Device Analytics"
        subtitle="Per-device utilization and health"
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
            title="Total Devices"
            value={totalDevices}
            subtitle={`${onlineDevices} online now`}
            icon={<Smartphone className="h-4 w-4" />}
            isLoading={isLoading}
          />
          <MetricCard
            title="Avg Scans/Device"
            value={avgScansPerDevice}
            subtitle={`${totalScans.toLocaleString()} total`}
            icon={<Activity className="h-4 w-4" />}
            isLoading={isLoading}
          />
          <MetricCard
            title="Devices with Errors"
            value={devicesWithErrors}
            subtitle={totalDevices > 0 ? `${((devicesWithErrors / totalDevices) * 100).toFixed(0)}% of fleet` : "N/A"}
            icon={<AlertTriangle className="h-4 w-4" />}
            isLoading={isLoading}
          />
          <MetricCard
            title="Multi-User Devices"
            value={usersPerDevice.filter((u) => u > 1).length}
            subtitle="Shared devices"
            icon={<Users className="h-4 w-4" />}
            isLoading={isLoading}
          />
        </div>

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <ChartCard
            title="Scans per Device"
            description="Top 10 most active devices"
            isLoading={isLoading}
          >
            <BarChart
              className="h-72"
              data={scansPerDevice}
              index="device"
              categories={["Scans"]}
              colors={["blue"]}
              showAnimation
              layout="vertical"
            />
          </ChartCard>

          <ChartCard
            title="Error Rate Distribution"
            description="Devices grouped by error rate"
            isLoading={isLoading}
          >
            <DonutChart
              className="h-72"
              data={errorRateDistribution}
              category="value"
              index="name"
              colors={["green", "yellow", "orange", "red"]}
              showAnimation
            />
          </ChartCard>
        </div>

        {/* User Distribution Chart */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <ChartCard
            title="Users per Device"
            description="Device sharing patterns"
            isLoading={isLoading}
          >
            <DonutChart
              className="h-64"
              data={userDistribution}
              category="value"
              index="name"
              colors={["blue", "cyan", "violet"]}
              showAnimation
            />
          </ChartCard>
        </div>

        {/* Device Table */}
        <ChartCard
          title="Device List"
          description={`${totalDevices} devices found`}
          isLoading={isLoading}
        >
          <DeviceTable devices={devices} isLoading={isLoading} />
        </ChartCard>
      </div>
    </div>
  )
}
