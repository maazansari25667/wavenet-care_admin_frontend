
"use client"

import { useEffect, useState } from "react"
import { Progress } from "@/components/ui/progress"
import axiosClient from "@/lib/axiosClient"
import { useAuth } from "@/components/providers/auth-provider"

interface AgentStatus {
  status: string
  count: number
  total: number
}

export function AgentStatusOverview() {
  const [statuses, setStatuses] = useState<AgentStatus[]>([])
  const [loading, setLoading] = useState(true)
  const [mounted, setMounted] = useState(false)
  const { isAuthenticated } = useAuth()

  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    if (!mounted || !isAuthenticated) return
    
    const fetchAgentStatus = async () => {
      try {
        const { data } = await axiosClient.get<AgentStatus[]>("/agent-status")
        setStatuses(data)
        console.log("✨ Agent status data:", data)
      } catch (error) {
        console.error("Failed to fetch agent status:", error)
      } finally {
        setLoading(false)
      }
    }

    fetchAgentStatus()
    
    // Refresh every 30 seconds
    const interval = setInterval(fetchAgentStatus, 30000)
    return () => clearInterval(interval)
  }, [mounted, isAuthenticated])

  const getColor = (status: string) => {
    switch (status) {
      case "AVAILABLE":
        return "bg-green-500"
      case "BUSY":
        return "bg-red-500"
      case "RINGING":
        return "bg-yellow-500"
      case "OFFLINE":
        return "bg-gray-500"
      default:
        return "bg-blue-500"
    }
  }

  if (!mounted) {
    return null
  }

  if (!isAuthenticated) {
    return (
      <div className="space-y-4">
        <p className="text-muted-foreground text-sm">Authentication required</p>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <p className="text-muted-foreground text-sm">Loading agent status...</p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {statuses.length === 0 ? (
        <p className="text-muted-foreground text-sm">No agent data available</p>
      ) : (
        statuses.map((status) => (
          <div key={status.status} className="space-y-1">
            <div className="flex justify-between text-sm">
              <span>{status.status}</span>
              <span className="text-muted-foreground">
                {status.count} / {status.total} agents
              </span>
            </div>
            <Progress
              value={(status.count / status.total) * 100}
              indicatorClassName={getColor(status.status)}
            />
          </div>
        ))
      )}
    </div>
  )
}

