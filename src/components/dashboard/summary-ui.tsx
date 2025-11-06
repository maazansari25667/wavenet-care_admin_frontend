"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { PhoneCall, Users, Activity, PhoneOff } from "lucide-react"
import axiosClient from "@/lib/axiosClient"
import { useAuth } from "@/components/providers/auth-provider"

interface DashboardSummary {
  totalCallsToday: number
  callsChangePercent: number | null
  activeAgents: number
  totalAgents: number
  avgDuration: number
  missedCalls: number
  totalSeconds: number
  outboundCalls: string
}

export function DashboardSummaryCards() {
  const [summary, setSummary] = useState<DashboardSummary | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isMounted, setIsMounted] = useState(false)
  const { isAuthenticated } = useAuth()

  useEffect(() => {
    setIsMounted(true)
  }, [])

  useEffect(() => {
    if (!isMounted || !isAuthenticated) return

    const fetchSummary = async () => {
      try {
        const { data } = await axiosClient.get<DashboardSummary>("/summary")
        setSummary(data)
      } catch (error) {
        console.error("Failed to fetch dashboard summary:", error)
      } finally {
        setIsLoading(false)
      }
    }
    fetchSummary()
  }, [isMounted, isAuthenticated])


  function formatDuration(seconds: number): string {
    if (!seconds || isNaN(seconds)) return "0s";

    if (seconds < 60) {
      return `${seconds.toFixed(2)}s`; // e.g. 9.26s
    }

    const mins = Math.floor(seconds / 60);
    const secs = (seconds % 60).toFixed(2);

    return `${mins}m ${secs}s`;
  }
  function formatHMS(totalSeconds: number): string {
    if (!totalSeconds || isNaN(totalSeconds)) return "00:00:00";

    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    return [hours, minutes, seconds]
      .map(v => String(v).padStart(2, "0"))
      .join(":");
  }

  if (!isMounted) {
    return null // Prevent hydration mismatch
  }

  if (!isAuthenticated) {
    return (
      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-5">
        <Card>
          <CardContent className="p-6">
            <p className="text-sm text-muted-foreground">Authentication required</p>
          </CardContent>
        </Card>
      </div>
    )
  }

  if (isLoading) {
    return (
      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-5">
        {Array.from({ length: 5 }).map((_, i) => (
          <Card key={i}>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Loading...</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">--</div>
              <p className="text-xs text-muted-foreground">Fetching data...</p>
            </CardContent>
          </Card>
        ))}
      </div>
    )
  }

  if (!summary) {
    return (
      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-5">
        <Card>
          <CardContent className="p-6">
            <p className="text-sm text-muted-foreground">Failed to load dashboard data</p>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-5">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="text-sm font-medium">Total Calls Today</CardTitle>
          <PhoneCall className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{summary.totalCallsToday}</div>
          <p className="text-xs text-muted-foreground">
            {summary.callsChangePercent !== null
              ? `${summary.callsChangePercent.toFixed(1)}% from yesterday`
              : "No data for yesterday"}
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="text-sm font-medium">Active Agents</CardTitle>
          <Users className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{summary.activeAgents}</div>
          <p className="text-xs text-muted-foreground">{summary.totalAgents} total agents</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="text-sm font-medium">Avg. Call Duration</CardTitle>
          <Activity className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{formatDuration(summary.avgDuration)}</div>
        </CardContent>
      </Card>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="text-sm font-medium">Total Outbound Calls</CardTitle>
          <Activity className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{summary.outboundCalls} calls</div>
        </CardContent>
      </Card>


      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="text-sm font-medium">Total Outbound Minutes</CardTitle>
          <PhoneOff className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{formatHMS(summary.totalSeconds)}</div>
        </CardContent>
      </Card>

    </div>
  )
}

