export interface SMSLog {
  id: string
  numbers: string
  content: string
  senderId: string
  status: "sent" | "delivered" | "failed" | "pending"
  createdAt: string
  updatedAt: string
  direction: "inbound" | "outbound"
  charged?: number
  errorMessage?: string
  route: number
}

export interface SMSSendRequest {
  phoneNumber?: string
  phoneNumbers?: string[]
  message: string
  senderId: string
  isBulk?: boolean
}

export interface SMSFilters {
  dateFrom?: string
  dateTo?: string
  sender?: string
  recipient?: string
  status?: string
  direction?: string
}

export interface SMSResponse {
  success: boolean
  message: string
  data?: any
  errors?: string[]
}

