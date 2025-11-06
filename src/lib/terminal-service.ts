import type { TerminalLog } from "@/types/terminal-types"
import axiosClient from "./axiosClient"

export class TerminalService {
  private static generateDummyLogs(): TerminalLog[] {
    const sources = ["nginx", "asterisk", "pm2"] as const
    const levels = ["error", "warning", "critical", "info"] as const

    const nginxMessages = [
      "404 Not Found: /api/users/undefined",
      "502 Bad Gateway: upstream server timeout",
      "413 Request Entity Too Large: client request body is too large",
      "SSL certificate expired for domain example.com",
      "Connection refused to upstream server 127.0.0.1:3000",
      "Rate limit exceeded for IP 192.168.1.100",
      "Invalid request method POST for static resource",
      "Upstream server returned empty response",
      "Client disconnected before response completed",
      "Memory allocation failed during request processing",
    ]

    const asteriskMessages = [
      "SIP registration failed for endpoint 1001@192.168.1.50",
      "RTP timeout on channel SIP/1001-00000001",
      "Codec negotiation failed: no common codec found",
      "Database connection lost, retrying...",
      "Call dropped: network unreachable",
      "Authentication failed for user agent 1002",
      "Dialplan execution error in context [internal]",
      "Channel allocation failed: maximum channels reached",
      "DTMF detection timeout on channel PJSIP/1003",
      "Conference bridge creation failed: insufficient resources",
    ]

    const pm2Messages = [
      "Application 'api-server' crashed with exit code 1",
      "Memory usage exceeded 512MB for process 'worker-1'",
      "Process 'scheduler' failed to restart after 5 attempts",
      "Cluster mode: worker 2 died unexpectedly",
      "Log rotation failed for application 'web-server'",
      "Health check failed for process 'background-jobs'",
      "CPU usage spike detected: 95% for 30 seconds",
      "Process 'redis-worker' stopped responding",
      "Automatic restart triggered for 'api-gateway'",
      "Environment variable missing: DATABASE_URL",
    ]

    const logs: TerminalLog[] = []
    const now = new Date()

    for (let i = 0; i < 200; i++) {
      const source = sources[Math.floor(Math.random() * sources.length)]
      const level = levels[Math.floor(Math.random() * levels.length)]

      let messages: string[]
      switch (source) {
        case "nginx":
          messages = nginxMessages
          break
        case "asterisk":
          messages = asteriskMessages
          break
        case "pm2":
          messages = pm2Messages
          break
      }

      const message = messages[Math.floor(Math.random() * messages.length)]
      const timestamp = new Date(now.getTime() - i * 1000 * Math.random() * 3600)

      logs.push({
        id: `log-${i}`,
        timestamp: timestamp.toISOString(),
        source,
        level,
        message,
        details: Math.random() > 0.7 ? `Additional context for ${source} error` : undefined,
        ip: Math.random() > 0.5 ? `192.168.1.${Math.floor(Math.random() * 255)}` : undefined,
        userId: Math.random() > 0.8 ? `user-${Math.floor(Math.random() * 1000)}` : undefined,
        component: `${source}-${Math.floor(Math.random() * 10)}`,
      })
    }

    return logs.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
  }


  static async getErrorLogs(): Promise<TerminalLog[]> {

    function inferLevel(message: string): "error" | "warning" | "info" | "critical" {
      const msg = message.toLowerCase()

      if (msg.includes("critical")) return "critical"
      if (msg.includes("error") || msg.includes("ERROR") || msg.includes("failed") || msg.includes("crashed")) return "error"
      if (msg.includes("warning") || msg.includes("deprecated")) return "warning"

      return "info"
    }
    try {
      const response = await axiosClient.get("/system-manager/error-reports")

      const rawLogs = response.data as Record<"nginx" | "asterisk" | "pm2", string[]>
      const logs: TerminalLog[] = []

      let index = 0
      const now = new Date()

      for (const source of Object.keys(rawLogs) as (keyof typeof rawLogs)[]) {
        for (const line of rawLogs[source]) {
          logs.push({
            id: `log-${index++}`,
            timestamp: new Date(now.getTime() - index * 1000 * Math.random() * 60).toISOString(),
            source,
            level: inferLevel(line), // explained below!
            message: line.slice(0, 150),
            details: line.length > 150 ? line : undefined,
            component: `${source}-log`,
          })
        }
      }

      return logs.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
    } catch (error) {
      console.error("Failed to fetch error logs:", error)
      throw new Error("Failed to fetch error logs from server")
    }
  }



  static async streamLogs(): Promise<TerminalLog> {
    // Fetch latest log (maybe just the last line or so)
    function inferLevel(message: string): "error" | "warning" | "info" | "critical" {
      const msg = message.toLowerCase()

      if (msg.includes("critical")) return "critical"
      if (msg.includes("error") || msg.includes("failed") || msg.includes("crashed")) return "error"
      if (msg.includes("warning") || msg.includes("deprecated")) return "warning"

      return "info"
    }

    const response = await axiosClient.get("/system-manager/error-reports")

    const logLine: string = response.data.line // Or adapt based on backend shape
    const source: "nginx" | "pm2" | "asterisk" = response.data.source

    const now = new Date()
    return {
      id: `log-${now.getTime()}`,
      timestamp: now.toISOString(),
      source,
      level: inferLevel(logLine),
      message: logLine.slice(0, 150),
      details: logLine.length > 150 ? logLine : undefined,
      component: `${source}-log`
    }
  }

}

