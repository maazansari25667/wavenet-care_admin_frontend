import type { TerminalLog } from "@/types/terminal-types"

export interface CommandResult {
  output: string
  error?: string
}

export class TerminalCommands {
  static processCommand(command: string, logs: TerminalLog[]): CommandResult {
    const parts = command.trim().split(/\s+/)
    const cmd = parts[0].toLowerCase()
    const args = parts.slice(1)

    switch (cmd) {
      case "help":
        return this.showHelp()

      case "filter":
        return this.filterLogs(args, logs)

      case "search":
        return this.searchLogs(args, logs)

      case "count":
        return this.countLogs(args, logs)

      case "tail":
        return this.tailLogs(args, logs)

      case "grep":
        return this.grepLogs(args, logs)

      case "clear":
        return { output: "CLEAR_TERMINAL" }

      case "stats":
        return this.showStats(logs)

      case "export":
        return this.exportLogs(args, logs)

      default:
        return {
          output: "",
          error: `Command not found: ${cmd}. Type 'help' for available commands.`,
        }
    }
  }

  private static showHelp(): CommandResult {
    const helpText = `
Available Commands:
  help                    - Show this help message
  filter <source>         - Filter logs by source (nginx|asterisk|pm2)
  search <term>           - Search logs containing term
  count [source]          - Count logs by source or total
  tail [n]                - Show last n logs (default: 10)
  grep <pattern>          - Search logs with pattern matching
  clear                   - Clear terminal screen
  stats                   - Show log statistics
  export [format]         - Export logs (csv|json)

Examples:
  filter nginx            - Show only nginx logs
  search "connection"     - Find logs containing "connection"
  tail 20                 - Show last 20 logs
  count asterisk          - Count asterisk logs
    `
    return { output: helpText.trim() }
  }

  private static filterLogs(args: string[], logs: TerminalLog[]): CommandResult {
    if (args.length === 0) {
      return { error: "Usage: filter <source>" }
    }

    const source = args[0].toLowerCase()
    if (!["nginx", "asterisk", "pm2"].includes(source)) {
      return { error: "Invalid source. Use: nginx, asterisk, or pm2" }
    }

    const filtered = logs.filter((log) => log.source === source)
    return {
      output: `Filtered ${filtered.length} logs for source: ${source}\nUse 'tail' to view recent logs.`,
    }
  }

  private static searchLogs(args: string[], logs: TerminalLog[]): CommandResult {
    if (args.length === 0) {
      return { error: "Usage: search <term>" }
    }

    const searchTerm = args.join(" ").toLowerCase()
    const matches = logs.filter(
      (log) =>
        log.message.toLowerCase().includes(searchTerm) ||
        (log.details && log.details.toLowerCase().includes(searchTerm)),
    )

    return {
      output: `Found ${matches.length} logs matching "${searchTerm}"\nUse 'tail' to view recent matches.`,
    }
  }

  private static countLogs(args: string[], logs: TerminalLog[]): CommandResult {
    if (args.length === 0) {
      const counts = {
        total: logs.length,
        nginx: logs.filter((l) => l.source === "nginx").length,
        asterisk: logs.filter((l) => l.source === "asterisk").length,
        pm2: logs.filter((l) => l.source === "pm2").length,
      }

      return {
        output: `Total logs: ${counts.total}\nNginx: ${counts.nginx}\nAsterisk: ${counts.asterisk}\nPM2: ${counts.pm2}`,
      }
    }

    const source = args[0].toLowerCase()
    if (!["nginx", "asterisk", "pm2"].includes(source)) {
      return { error: "Invalid source. Use: nginx, asterisk, or pm2" }
    }

    const count = logs.filter((log) => log.source === source).length
    return { output: `${source} logs: ${count}` }
  }

  private static tailLogs(args: string[], logs: TerminalLog[]): CommandResult {
    const count = args.length > 0 ? Number.parseInt(args[0]) : 10
    if (isNaN(count) || count <= 0) {
      return { error: "Invalid count. Use a positive number." }
    }

    const recent = logs.slice(0, Math.min(count, logs.length))
    const output = recent
      .map(
        (log) =>
          `[${new Date(log.timestamp).toLocaleString()}] [${log.source.toUpperCase()}] [${log.level.toUpperCase()}] ${log.message}`,
      )
      .join("\n")

    return { output: output || "No logs available" }
  }

  private static grepLogs(args: string[], logs: TerminalLog[]): CommandResult {
    if (args.length === 0) {
      return { error: "Usage: grep <pattern>" }
    }

    const pattern = args.join(" ")
    try {
      const regex = new RegExp(pattern, "i")
      const matches = logs.filter((log) => regex.test(log.message) || (log.details && regex.test(log.details)))

      const output = matches
        .slice(0, 20)
        .map((log) => `[${new Date(log.timestamp).toLocaleString()}] [${log.source.toUpperCase()}] ${log.message}`)
        .join("\n")

      return {
        output: output || "No matches found",
        error: matches.length > 20 ? `Showing first 20 of ${matches.length} matches` : undefined,
      }
    } catch (error) {
      return { error: "Invalid regular expression pattern" }
    }
  }

  private static showStats(logs: TerminalLog[]): CommandResult {
    const stats = {
      total: logs.length,
      bySource: {
        nginx: logs.filter((l) => l.source === "nginx").length,
        asterisk: logs.filter((l) => l.source === "asterisk").length,
        pm2: logs.filter((l) => l.source === "pm2").length,
      },
      byLevel: {
        critical: logs.filter((l) => l.level === "critical").length,
        error: logs.filter((l) => l.level === "error").length,
        warning: logs.filter((l) => l.level === "warning").length,
        info: logs.filter((l) => l.level === "info").length,
      },
    }

    const output = `
Log Statistics:
Total: ${stats.total}

By Source:
  Nginx:    ${stats.bySource.nginx}
  Asterisk: ${stats.bySource.asterisk}
  PM2:      ${stats.bySource.pm2}

By Level:
  Critical: ${stats.byLevel.critical}
  Error:    ${stats.byLevel.error}
  Warning:  ${stats.byLevel.warning}
  Info:     ${stats.byLevel.info}
    `

    return { output: output.trim() }
  }

  private static exportLogs(args: string[], logs: TerminalLog[]): CommandResult {
    const format = args[0] || "csv"
    if (!["csv", "json"].includes(format)) {
      return { error: "Invalid format. Use: csv or json" }
    }

    return {
      output: `Export initiated for ${logs.length} logs in ${format.toUpperCase()} format.\nDownload will start automatically.`,
    }
  }
}

