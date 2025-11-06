export interface SIPDetails {
  SIPTech: string
  firstName: string
  lastName: string
  name: string
  password: string
  phoneNumber: string
  sipPassword: string
  sipUname: string
  status: string
  systemCompanyId: number
  updatedAt: string
  profilePicture: string
}

export interface User {
  id: string
  name: string
  user: SIPDetails
}

export type AgentStatusType =
  | "OFFLINE"
  | "AVAILABLE"
  | "RINGING"
  | "DIALING"
  | "ICE GATHERING COMPLETE"
  | "ICE GATHERING"
  | "RTC CONNECTING"
  | "RTC CONNECTED"
  | "ON CALL"
  | "ONLINE"
  | "BUSY"
  | "REJECTED"
  | "CANCELED"
  | "FAILED"
  | "CONNECTING"
  | "ERROR"
  | "OUTBOUND(RINGING)"

export interface AgentStatus {
  id: string
  name: string
  email?: string
  profileImage?: string
  status: AgentStatusType
  extension?: string
  department?: string
  currentCall?: {
    duration: number
    phoneNumber: string
    callType: "inbound" | "outbound"
    intensity: number // 0-100 for animation intensity
  }
  lastActivity?: Date
  totalCallsToday?: number
  avgCallDuration?: number
  user?: SIPDetails
}

export interface AgentStatusResponse {
  agents: AgentStatus[]
  totalAgents: number
  activeAgents: number
  timestamp: Date
}

export interface SocketAgentUpdate {
  type: "status_change" | "call_start" | "call_end" | "call_update"
  agentId: string
  data: Partial<AgentStatus>
  timestamp: Date
}

