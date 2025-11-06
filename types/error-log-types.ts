export interface ErrorLog {
  id: string
  timestamp: string
  source: "nginx" | "asterisk" | "pm2"
  level: "error" | "warning" | "critical" | "info"
  message: string
  details?: string
  ip?: string
  userId?: string
  component?: string
  stackTrace?: string
}

export interface ErrorLogFilters {
  source?: "nginx" | "asterisk" | "pm2" | "all"
  level?: "error" | "warning" | "critical" | "info" | "all"
  dateFrom?: string
  dateTo?: string
  searchTerm?: string
}

export interface ErrorLogResponse {
  logs: ErrorLog[]
  total: number
  page: number
  limit: number
}

export interface ErrorLogStats {
  total: number
  bySource: {
    nginx: number
    asterisk: number
    pm2: number
  }
  byLevel: {
    error: number
    warning: number
    critical: number
    info: number
  }
}

