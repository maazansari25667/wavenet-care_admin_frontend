
"use client"

import { useEffect, useRef, useState, useCallback } from "react"
import { socketService } from "@/lib/socket-service"
import { AgentStatusType } from "../../types/agent-status-types"
import { AgentStatus } from "../../types/agent-status-type"

export function useSocket() {
  const [isConnected, setIsConnected] = useState(false)
  const [connectionError, setConnectionError] = useState<string | null>(null)
  const reconnectTimeoutRef = useRef<NodeJS.Timeout>()

  useEffect(() => {
    const connectSocket = async () => {
      try {
        await socketService.connect()
        setIsConnected(true)
        setConnectionError(null)
      } catch (error) {
        setIsConnected(false)
        setConnectionError(error instanceof Error ? error.message : "Connection failed")

        // Retry connection after delay
        reconnectTimeoutRef.current = setTimeout(connectSocket, 5000)
      }
    }

    connectSocket()

    return () => {
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current)
      }
    }
  }, [])

  return {
    isConnected,
    connectionError,
    socket: socketService,
  }
}

// Helper function to map backend status to UI-friendly status
const mapBackendStatusToUIStatus = (
  backendStatus: AgentStatusType,
): "available" | "busy" | "ringing" | "offline" | "break" | "communicating" => {
  switch (backendStatus) {
    case "AVAILABLE":
    case "ONLINE":
      return "available"
    case "ON CALL":
    case "RTC CONNECTED":
      return "communicating"
    case "RINGING":
    case "DIALING":
    case "OUTBOUND(RINGING)":
      return "ringing"
    case "BUSY":
      return "busy"
    case "OFFLINE":
    case "FAILED":
    case "ERROR":
    case "REJECTED":
    case "CANCELED":
      return "offline"
    case "CONNECTING":
    case "RTC CONNECTING":
    case "ICE GATHERING":
    case "ICE GATHERING COMPLETE":
      return "busy"
    default:
      return "offline"
  }
}

// Helper function to determine if agent is actively communicating
const isAgentCommunicating = (status: AgentStatusType): boolean => {
  return ["ON CALL", "RTC CONNECTED"].includes(status)
}

// Helper function to get call intensity based on status
const getCallIntensity = (status: AgentStatusType): number => {
  switch (status) {
    case "ON CALL":
      return Math.floor(Math.random() * 40) + 60 // 60-100%
    case "RTC CONNECTED":
      return Math.floor(Math.random() * 30) + 50 // 50-80%
    case "RINGING":
    case "OUTBOUND(RINGING)":
      return Math.floor(Math.random() * 20) + 30 // 30-50%
    default:
      return 0
  }
}

export function useAgentStatus() {
  const [agents, setAgents] = useState<AgentStatus[]>([])
  const [loading, setLoading] = useState(false)
  const { socket, isConnected } = useSocket()



  const updateAgent = useCallback((agentPayload: any) => {
    const agentsArray = Array.isArray(agentPayload) ? agentPayload : [agentPayload]
    console.log("✨ Received agent update(s):", agentsArray)

    setAgents((prevAgents) => {
      let updatedAgents = [...prevAgents]

      for (const agentData of agentsArray) {
        const agentId = agentData.id || agentData.agentId || agentData.user?.id
        if (!agentId) continue

        const mappedStatus = mapBackendStatusToUIStatus(agentData.status)
        const isCommunicating = isAgentCommunicating(agentData.status)

        const updatedAgent: AgentStatus = {
          id: agentId,
          name:
            agentData.name ||
            agentData.user?.name ||
            `${agentData.user?.firstName} ${agentData.user?.lastName}` ||
            "Unknown Agent",
          email: agentData.email || agentData.user?.name,
          profileImage: agentData.profileImage || agentData.user?.profilePicture,
          status: mappedStatus,
          extension: agentData.extension || agentData.user?.phoneNumber,
          department: agentData.department || "General",
          lastActivity: new Date(),
          totalCallsToday: agentData.totalCallsToday || 0,
          avgCallDuration: agentData.avgCallDuration || 0,
          currentCall: isCommunicating
            ? {
              duration: Math.floor(Math.random() * 600) + 30,
              phoneNumber: agentData.currentCall?.phoneNumber || `+1-555-${Math.floor(Math.random() * 9000) + 1000}`,
              callType: agentData.currentCall?.callType || (Math.random() > 0.5 ? "inbound" : "outbound"),
              intensity: getCallIntensity(agentData.status),
            }
            : undefined,
        }

        const existingIndex = updatedAgents.findIndex((agent) => agent.id === agentId)

        if (existingIndex >= 0) {
          updatedAgents[existingIndex] = { ...updatedAgents[existingIndex], ...updatedAgent }
        } else {
          updatedAgents.push(updatedAgent)
        }
      }

      return updatedAgents
    })
    setLoading(false)
  }, [])

  useEffect(() => {
    if (!isConnected) return

    const unsubscribeAgentStatus = socket.subscribe("agent:status", updateAgent)
    const unsubscribeAgentInit = socket.subscribe("agent:init", updateAgent)

    return () => {
      unsubscribeAgentStatus()
      unsubscribeAgentInit()
    }
  }, [isConnected, socket, updateAgent])

  return {
    agents,
    loading,
    isConnected,
  }
}

export function useAgentMonitor(agentId: string | null) {
  const [agent, setAgent] = useState<AgentStatus | null>(null)
  const { socket, isConnected } = useSocket()

  const updateMonitoredAgent = useCallback(
    (agentData: any) => {
      const receivedAgentId = agentData.id || agentData.agentId || agentData.user?.id

      if (receivedAgentId === agentId) {
        const mappedStatus = mapBackendStatusToUIStatus(agentData.status)
        const isCommunicating = isAgentCommunicating(agentData.status)

        setAgent((prevAgent) => {
          if (!prevAgent) return null

          return {
            ...prevAgent,
            status: mappedStatus,
            lastActivity: new Date(),
            currentCall: isCommunicating
              ? {
                duration: prevAgent.currentCall
                  ? prevAgent.currentCall.duration + 1
                  : Math.floor(Math.random() * 600) + 30,
                phoneNumber:
                  agentData.currentCall?.phoneNumber ||
                  prevAgent.currentCall?.phoneNumber ||
                  `+1-555-${Math.floor(Math.random() * 9000) + 1000}`,
                callType:
                  agentData.currentCall?.callType ||
                  prevAgent.currentCall?.callType ||
                  (Math.random() > 0.5 ? "inbound" : "outbound"),
                intensity: getCallIntensity(agentData.status),
              }
              : undefined,
          }
        })
      }
    },
    [agentId],
  )

  useEffect(() => {
    if (!isConnected || !agentId) return

    const unsubscribeAgentStatus = socket.subscribe("agent:status", updateMonitoredAgent)
    const unsubscribeAgentInit = socket.subscribe("agent:init", updateMonitoredAgent)

    return () => {
      unsubscribeAgentInit()
      unsubscribeAgentStatus()
    }
  }, [isConnected, agentId, socket, updateMonitoredAgent])

  return {
    agent,
    isConnected,
  }
}

