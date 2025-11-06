import type { ErrorLog, ErrorLogFilters, ErrorLogResponse, ErrorLogStats } from "@/types/error-log-types"

// Dummy data for demonstration
const generateDummyLogs = (): ErrorLog[] => {
  const sources: Array<"nginx" | "asterisk" | "pm2"> = ["nginx", "asterisk", "pm2"]
  const levels: Array<"error" | "warning" | "critical" | "info"> = ["error", "warning", "critical", "info"]

  const nginxMessages = [
    "Connection timeout to upstream server",
    "404 Not Found: /api/invalid-endpoint",
    "SSL certificate verification failed",
    "Rate limit exceeded for IP 192.168.1.100",
    "Upstream server returned 500 Internal Server Error",
    "Failed to resolve upstream server hostname",
    "Client disconnected before response was sent",
    "Request entity too large (413)",
  ]

  const asteriskMessages = [
    "SIP registration failed for extension 1001",
    "Channel hangup detected on SIP/1002-00000001",
    "Failed to authenticate SIP peer",
    "Codec negotiation failed",
    "RTP timeout on channel SIP/1003-00000002",
    "Database connection lost",
    "Memory allocation failed",
    "Invalid dialplan context",
  ]

  const pm2Messages = [
    "Application crashed with exit code 1",
    "Memory usage exceeded threshold (512MB)",
    "Process restart limit reached",
    "Failed to start application on port 3000",
    "Cluster worker died unexpectedly",
    "Log rotation failed",
    "Health check failed",
    "Environment variable not found",
  ]

  const logs: ErrorLog[] = []

  for (let i = 0; i < 150; i++) {
    const source = sources[Math.floor(Math.random() * sources.length)]
    const level = levels[Math.floor(Math.random() * levels.length)]
    const timestamp = new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000).toISOString()

    let message = ""
    let component = ""

    switch (source) {
      case "nginx":
        message = nginxMessages[Math.floor(Math.random() * nginxMessages.length)]
        component = "web-server"
        break
      case "asterisk":
        message = asteriskMessages[Math.floor(Math.random() * asteriskMessages.length)]
        component = "pbx-core"
        break
      case "pm2":
        message = pm2Messages[Math.floor(Math.random() * pm2Messages.length)]
        component = "process-manager"
        break
    }

    logs.push({
      id: `log-${i + 1}`,
      timestamp,
      source,
      level,
      message,
      component,
      ip: `192.168.1.${Math.floor(Math.random() * 255)}`,
      userId: Math.random() > 0.7 ? `user-${Math.floor(Math.random() * 100)}` : undefined,
      details: Math.random() > 0.5 ? `Additional context for ${message.toLowerCase()}` : undefined,
      stackTrace:
        level === "critical"
          ? `Error stack trace:\n  at Function.${source}Handler\n  at processRequest\n  at handleError`
          : undefined,
    })
  }

  return logs.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
}

const dummyLogs = generateDummyLogs()

export class ErrorLogService {
  static async getErrorLogs(page = 1, limit = 20, filters: ErrorLogFilters = {}): Promise<ErrorLogResponse> {
    try {
      // In a real implementation, this would be an API call
      // const response = await axiosClient.get('/api/error-logs', {
      //   params: { page, limit, ...filters }
      // });

      // For now, we'll simulate the API response with dummy data
      await new Promise((resolve) => setTimeout(resolve, 500)) // Simulate network delay

      let filteredLogs = [...dummyLogs]

      // Apply filters
      if (filters.source && filters.source !== "all") {
        filteredLogs = filteredLogs.filter((log) => log.source === filters.source)
      }

      if (filters.level && filters.level !== "all") {
        filteredLogs = filteredLogs.filter((log) => log.level === filters.level)
      }

      if (filters.searchTerm) {
        const searchTerm = filters.searchTerm.toLowerCase()
        filteredLogs = filteredLogs.filter(
          (log) =>
            log.message.toLowerCase().includes(searchTerm) ||
            log.component?.toLowerCase().includes(searchTerm) ||
            log.details?.toLowerCase().includes(searchTerm),
        )
      }

      if (filters.dateFrom) {
        filteredLogs = filteredLogs.filter((log) => new Date(log.timestamp) >= new Date(filters.dateFrom!))
      }

      if (filters.dateTo) {
        filteredLogs = filteredLogs.filter((log) => new Date(log.timestamp) <= new Date(filters.dateTo!))
      }

      const total = filteredLogs.length
      const startIndex = (page - 1) * limit
      const paginatedLogs = filteredLogs.slice(startIndex, startIndex + limit)

      return {
        logs: paginatedLogs,
        total,
        page,
        limit,
      }
    } catch (error) {
      console.error("Failed to fetch error logs:", error)
      throw new Error("Failed to fetch error logs")
    }
  }

  static async getErrorLogStats(): Promise<ErrorLogStats> {
    try {
      // In a real implementation, this would be an API call
      // const response = await axiosClient.get('/api/error-logs/stats');

      await new Promise((resolve) => setTimeout(resolve, 300))

      const stats: ErrorLogStats = {
        total: dummyLogs.length,
        bySource: {
          nginx: dummyLogs.filter((log) => log.source === "nginx").length,
          asterisk: dummyLogs.filter((log) => log.source === "asterisk").length,
          pm2: dummyLogs.filter((log) => log.source === "pm2").length,
        },
        byLevel: {
          error: dummyLogs.filter((log) => log.level === "error").length,
          warning: dummyLogs.filter((log) => log.level === "warning").length,
          critical: dummyLogs.filter((log) => log.level === "critical").length,
          info: dummyLogs.filter((log) => log.level === "info").length,
        },
      }

      return stats
    } catch (error) {
      console.error("Failed to fetch error log stats:", error)
      throw new Error("Failed to fetch error log stats")
    }
  }

  static async exportErrorLogs(filters: ErrorLogFilters = {}): Promise<Blob> {
    try {
      // In a real implementation, this would be an API call
      // const response = await axiosClient.get('/api/error-logs/export', {
      //   params: filters,
      //   responseType: 'blob'
      // });

      await new Promise((resolve) => setTimeout(resolve, 1000))

      // Generate CSV content
      const headers = ["Timestamp", "Source", "Level", "Component", "Message", "IP", "User ID", "Details"]
      const csvContent = [
        headers.join(","),
        ...dummyLogs.map((log) =>
          [
            log.timestamp,
            log.source,
            log.level,
            log.component || "",
            `"${log.message.replace(/"/g, '""')}"`,
            log.ip || "",
            log.userId || "",
            `"${(log.details || "").replace(/"/g, '""')}"`,
          ].join(","),
        ),
      ].join("\n")

      return new Blob([csvContent], { type: "text/csv" })
    } catch (error) {
      console.error("Failed to export error logs:", error)
      throw new Error("Failed to export error logs")
    }
  }
}

