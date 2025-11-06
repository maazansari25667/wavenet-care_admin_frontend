export interface AgentStatus {
  id: string
  name: string
  email: string
  profileImage?: string
  status: "available" | "busy" | "ringing" | "offline" | "break" | "communicating"
  extension: string
  department: string
  currentCall?: {
    duration: number
    phoneNumber: string
    callType: "inbound" | "outbound"
    intensity: number // 0-100 for animation intensity
  }
  lastActivity: Date
  totalCallsToday: number
  avgCallDuration: number
}

export interface AgentStatusResponse {
  agents: AgentStatus[]
  totalAgents: number
  activeAgents: number
  timestamp: Date
}

