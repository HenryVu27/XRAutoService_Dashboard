"use client"

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@tremor/react"
import { Badge } from "@/components/ui/badge"
import { formatDateTime } from "@/lib/utils"

export interface DeviceData {
  deviceId: string
  lastSeen: string
  totalScans: number
  errorCount: number
  errorRate: number
  usersLoggedIn: string[]
  isOnline: boolean
}

interface DeviceTableProps {
  devices: DeviceData[]
  isLoading?: boolean
}

export function DeviceTable({ devices, isLoading }: DeviceTableProps) {
  if (isLoading) {
    return (
      <div className="space-y-3">
        {[...Array(5)].map((_, i) => (
          <div key={i} className="h-12 bg-muted animate-pulse rounded" />
        ))}
      </div>
    )
  }

  if (devices.length === 0) {
    return (
      <div className="flex items-center justify-center h-48 text-muted-foreground">
        No device data available
      </div>
    )
  }

  return (
    <Table>
      <TableHead>
        <TableRow>
          <TableHeader>Device ID</TableHeader>
          <TableHeader>Status</TableHeader>
          <TableHeader>Last Seen</TableHeader>
          <TableHeader className="text-right">Scans</TableHeader>
          <TableHeader className="text-right">Error Rate</TableHeader>
          <TableHeader>Users</TableHeader>
        </TableRow>
      </TableHead>
      <TableBody>
        {devices.map((device) => (
          <TableRow key={device.deviceId}>
            <TableCell className="font-mono text-sm">
              {device.deviceId.slice(0, 12)}...
            </TableCell>
            <TableCell>
              <Badge variant={device.isOnline ? "success" : "secondary"}>
                {device.isOnline ? "Online" : "Offline"}
              </Badge>
            </TableCell>
            <TableCell className="text-sm text-muted-foreground">
              {formatDateTime(device.lastSeen)}
            </TableCell>
            <TableCell className="text-right font-medium">
              {device.totalScans}
            </TableCell>
            <TableCell className="text-right">
              <span
                className={
                  device.errorRate > 5
                    ? "text-red-500"
                    : device.errorRate > 2
                    ? "text-yellow-500"
                    : "text-green-500"
                }
              >
                {device.errorRate.toFixed(1)}%
              </span>
            </TableCell>
            <TableCell>
              <div className="flex gap-1 flex-wrap">
                {device.usersLoggedIn.slice(0, 2).map((user) => (
                  <Badge key={user} variant="outline" className="text-xs">
                    {user}
                  </Badge>
                ))}
                {device.usersLoggedIn.length > 2 && (
                  <Badge variant="outline" className="text-xs">
                    +{device.usersLoggedIn.length - 2}
                  </Badge>
                )}
              </div>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
