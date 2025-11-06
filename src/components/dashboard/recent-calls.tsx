
"use client"

import { useEffect, useState } from "react"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { PhoneIncoming, PhoneOutgoing } from "lucide-react"
import axiosClient from "@/lib/axiosClient"
import { useAuth } from "@/components/providers/auth-provider"

interface RecentCall {
  id: string
  callerId: string
  calleeId: string | null
  direction: "INBOUND" | "OUTBOUND"
  status: string
  duration: number | null
  createdAt: string
  agent?: { name: string } | null
}

export function RecentCalls() {
  const [calls, setCalls] = useState<RecentCall[]>([])
  const [mounted, setMounted] = useState(false)
  const { isAuthenticated } = useAuth()

  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    if (!mounted || !isAuthenticated) return
    
    const fetchRecentCalls = async () => {
      try {
        const { data } = await axiosClient.get<RecentCall[]>("/recent-calls")
        setCalls(data)
      } catch (error) {
        console.error("Failed to fetch recent calls:", error)
      }
    }
    fetchRecentCalls()
  }, [mounted, isAuthenticated])

  const formatDuration = (seconds: number | null) => {
    if (!seconds || seconds === 0) return "-"
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins}m ${secs}s`
  }

  const formatTime = (dateString: string) => {
    return new Date(dateString).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    })
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "CONNECTED":
        return "bg-green-500"
      case "HUNGUP":
        return "bg-gray-500"
      case "MISSED":
        return "bg-red-500"
      case "TRANSFERRED":
        return "bg-blue-500"
      case "RINGING":
        return "bg-yellow-500"
      case "FAILED":
        return "bg-red-700"
      default:
        return "bg-gray-500"
    }
  }

  if (!mounted) {
    return null
  }

  if (!isAuthenticated) {
    return <p className="text-sm text-muted-foreground">Authentication required</p>
  }

  if (calls.length === 0) {
    return <p className="text-sm text-muted-foreground">No recent calls</p>
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Time</TableHead>
          <TableHead>Direction</TableHead>
          <TableHead>From</TableHead>
          <TableHead>To</TableHead>
          <TableHead>Status</TableHead>
          <TableHead>Duration</TableHead>
          <TableHead>Agent</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {calls.map((call) => (
          <TableRow key={call.id}>
            <TableCell>{formatTime(call.createdAt)}</TableCell>
            <TableCell>
              {call.direction === "INBOUND" ? (
                <div className="flex items-center">
                  <PhoneIncoming className="mr-2 h-4 w-4 text-green-500" />
                  <span>Inbound</span>
                </div>
              ) : (
                <div className="flex items-center">
                  <PhoneOutgoing className="mr-2 h-4 w-4 text-blue-500" />
                  <span>Outbound</span>
                </div>
              )}
            </TableCell>
            <TableCell>{call.callerId}</TableCell>
            <TableCell>{call.calleeId || "-"}</TableCell>
            <TableCell>
              <Badge className={getStatusColor(call.status)}>{call.status}</Badge>
            </TableCell>
            <TableCell>{formatDuration(call.duration)}</TableCell>
            <TableCell>{call.agent?.name || "-"}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}

