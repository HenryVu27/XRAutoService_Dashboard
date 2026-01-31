"use client"

import { Badge } from "@/components/ui/badge"
import { formatDateTime, formatDuration } from "@/lib/utils"
import { Clock, User, Scan, Mic } from "lucide-react"

export interface SessionData {
  sessionId: string
  userId: string
  deviceId: string
  startTime: string
  endTime?: string
  duration?: number
  scanCount: number
  voiceInputCount: number
  vehicleTypes: string[]
}

interface SessionTimelineProps {
  sessions: SessionData[]
  isLoading?: boolean
}

export function SessionTimeline({ sessions, isLoading }: SessionTimelineProps) {
  if (isLoading) {
    return (
      <div className="space-y-4">
        {[...Array(5)].map((_, i) => (
          <div key={i} className="h-24 bg-muted animate-pulse rounded" />
        ))}
      </div>
    )
  }

  if (sessions.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-48 text-muted-foreground">
        <Clock className="h-8 w-8 mb-2 opacity-50" />
        <p>No sessions recorded</p>
      </div>
    )
  }

  return (
    <div className="relative">
      {/* Timeline line */}
      <div className="absolute left-4 top-0 bottom-0 w-px bg-border" />

      <div className="space-y-4">
        {sessions.map((session, index) => (
          <div key={session.sessionId} className="relative pl-10">
            {/* Timeline dot */}
            <div className="absolute left-2.5 top-3 h-3 w-3 rounded-full border-2 border-background bg-primary" />

            <div className="p-4 border rounded-lg hover:bg-muted/50 transition-colors">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <User className="h-4 w-4 text-muted-foreground" />
                  <span className="font-medium">{session.userId}</span>
                  <Badge variant={session.endTime ? "secondary" : "success"}>
                    {session.endTime ? "Completed" : "Active"}
                  </Badge>
                </div>
                <span className="text-sm text-muted-foreground">
                  {formatDateTime(session.startTime)}
                </span>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-muted-foreground" />
                  <span>
                    {session.duration
                      ? formatDuration(session.duration)
                      : "In progress"}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Scan className="h-4 w-4 text-muted-foreground" />
                  <span>{session.scanCount} scans</span>
                </div>
                <div className="flex items-center gap-2">
                  <Mic className="h-4 w-4 text-muted-foreground" />
                  <span>{session.voiceInputCount} voice inputs</span>
                </div>
                <div className="font-mono text-xs text-muted-foreground truncate">
                  {session.deviceId.slice(0, 16)}...
                </div>
              </div>

              {session.vehicleTypes.length > 0 && (
                <div className="flex gap-1 mt-3 flex-wrap">
                  {session.vehicleTypes.map((vehicle) => (
                    <Badge key={vehicle} variant="outline" className="text-xs">
                      {vehicle}
                    </Badge>
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
