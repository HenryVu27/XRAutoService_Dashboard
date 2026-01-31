"use client"

import { Badge } from "@/components/ui/badge"
import { formatDateTime } from "@/lib/utils"
import { AlertCircle, AlertTriangle, Info } from "lucide-react"

export interface ErrorData {
  id: string
  timestamp: string
  type: string
  message: string
  deviceId: string
  severity: "error" | "warning" | "info"
  stackTrace?: string
}

interface ErrorListProps {
  errors: ErrorData[]
  isLoading?: boolean
}

export function ErrorList({ errors, isLoading }: ErrorListProps) {
  if (isLoading) {
    return (
      <div className="space-y-3">
        {[...Array(5)].map((_, i) => (
          <div key={i} className="h-20 bg-muted animate-pulse rounded" />
        ))}
      </div>
    )
  }

  if (errors.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-48 text-muted-foreground">
        <AlertCircle className="h-8 w-8 mb-2 opacity-50" />
        <p>No errors recorded</p>
      </div>
    )
  }

  const getIcon = (severity: string) => {
    switch (severity) {
      case "error":
        return <AlertCircle className="h-4 w-4 text-red-500" />
      case "warning":
        return <AlertTriangle className="h-4 w-4 text-yellow-500" />
      default:
        return <Info className="h-4 w-4 text-blue-500" />
    }
  }

  const getBadgeVariant = (severity: string) => {
    switch (severity) {
      case "error":
        return "destructive" as const
      case "warning":
        return "warning" as const
      default:
        return "secondary" as const
    }
  }

  return (
    <div className="space-y-3 max-h-[600px] overflow-y-auto">
      {errors.map((error) => (
        <div
          key={error.id}
          className="flex gap-3 p-3 border rounded-lg hover:bg-muted/50 transition-colors"
        >
          <div className="mt-0.5">{getIcon(error.severity)}</div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <Badge variant={getBadgeVariant(error.severity)} className="text-xs">
                {error.type}
              </Badge>
              <span className="text-xs text-muted-foreground">
                {formatDateTime(error.timestamp)}
              </span>
            </div>
            <p className="text-sm font-medium truncate">{error.message}</p>
            <p className="text-xs text-muted-foreground font-mono">
              Device: {error.deviceId.slice(0, 12)}...
            </p>
            {error.stackTrace && (
              <details className="mt-2">
                <summary className="text-xs text-muted-foreground cursor-pointer hover:text-foreground">
                  Stack trace
                </summary>
                <pre className="mt-1 text-xs bg-muted p-2 rounded overflow-x-auto">
                  {error.stackTrace}
                </pre>
              </details>
            )}
          </div>
        </div>
      ))}
    </div>
  )
}
