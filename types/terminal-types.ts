export interface TerminalLog {
  id: string
  timestamp: string
  source: "nginx" | "asterisk" | "pm2"
  level: "error" | "warning" | "critical" | "info"
  message: string
  details?: string
  ip?: string
  userId?: string
  component?: string
}

export interface TerminalCommand {
  id: string
  command: string
  timestamp: string
  output?: string
  error?: string
}

export interface TerminalState {
  logs: TerminalLog[]
  filteredLogs: TerminalLog[]
  commandHistory: string[]
  currentCommand: string
  isLoading: boolean
  error: string | null
  filters: {
    source?: string
    level?: string
    search?: string
    dateFrom?: string
    dateTo?: string
  }
}

export interface TerminalConfig {
  maxLogs: number
  autoScroll: boolean
  showTimestamps: boolean
  colorScheme: "dark" | "light" | "matrix"
}

