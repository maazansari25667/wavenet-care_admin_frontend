"use client"

import type React from "react"

import { useState, useEffect, useRef, useCallback } from "react"
import { TerminalService } from "@/lib/terminal-service"
import { TerminalCommands } from "@/lib/terminal-commands"
import type { TerminalCommand, TerminalState } from "@/types/terminal-types"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"
import { Terminal, Play, Pause, RotateCcw, Settings, Maximize2, Minimize2 } from "lucide-react"

interface TerminalInterfaceProps {
  className?: string
}

export function TerminalInterface({ className }: TerminalInterfaceProps) {
  const [state, setState] = useState<TerminalState>({
    logs: [],
    filteredLogs: [],
    commandHistory: [],
    currentCommand: "",
    isLoading: true,
    error: null,
    filters: {},
  })

  const [commands, setCommands] = useState<TerminalCommand[]>([])
  const [historyIndex, setHistoryIndex] = useState(-1)
  const [isStreaming, setIsStreaming] = useState(false)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [autoScroll, setAutoScroll] = useState(true)

  const terminalRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const outputRef = useRef<HTMLDivElement>(null)
  const streamingInterval = useRef<NodeJS.Timeout>()

  const { toast } = useToast()

  const scrollToBottom = useCallback(() => {
    if (autoScroll && outputRef.current) {
      outputRef.current.scrollTop = outputRef.current.scrollHeight
    }
  }, [autoScroll])

  const loadLogs = useCallback(async () => {
    try {
      setState((prev) => ({ ...prev, isLoading: true, error: null }))
      const logs = await TerminalService.getErrorLogs()
      setState((prev) => ({
        ...prev,
        logs,
        filteredLogs: logs,
        isLoading: false,
      }))

      // Add welcome message
      const welcomeCommand: TerminalCommand = {
        id: `cmd-welcome`,
        command: "system",
        timestamp: new Date().toISOString(),
        output: `Terminal Error Log Viewer v1.0.0
Loaded ${logs.length} error logs from Nginx, Asterisk, and PM2.
Type 'help' for available commands.`,
      }
      setCommands([welcomeCommand])
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Failed to load logs"
      setState((prev) => ({
        ...prev,
        isLoading: false,
        error: errorMessage,
      }))
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      })
    }
  }, [toast])

  const executeCommand = useCallback(
    (command: string) => {
      if (!command.trim()) return

      const newCommand: TerminalCommand = {
        id: `cmd-${Date.now()}`,
        command,
        timestamp: new Date().toISOString(),
      }

      // Add to command history
      setState((prev) => ({
        ...prev,
        commandHistory: [command, ...prev.commandHistory.slice(0, 49)], // Keep last 50 commands
        currentCommand: "",
      }))

      // Process command
      const result = TerminalCommands.processCommand(command, state.logs)

      if (result.output === "CLEAR_TERMINAL") {
        setCommands([])
        return
      }

      newCommand.output = result.output
      newCommand.error = result.error

      setCommands((prev) => [...prev, newCommand])
      setHistoryIndex(-1)

      // Handle special commands
      if (command.startsWith("export")) {
        handleExport(command)
      }
    },
    [state.logs],
  )

  const handleExport = useCallback(
    async (command: string) => {
      const format = command.split(" ")[1] || "csv"
      try {
        const dataStr =
          format === "json"
            ? JSON.stringify(state.logs, null, 2)
            : state.logs
              .map((log) => `${log.timestamp},${log.source},${log.level},"${log.message.replace(/"/g, '""')}"`)
              .join("\n")

        const blob = new Blob([dataStr], {
          type: format === "json" ? "application/json" : "text/csv",
        })
        const url = URL.createObjectURL(blob)
        const a = document.createElement("a")
        a.href = url
        a.download = `error-logs-${new Date().toISOString().split("T")[0]}.${format}`
        document.body.appendChild(a)
        a.click()
        URL.revokeObjectURL(url)
        document.body.removeChild(a)
      } catch (error) {
        toast({
          title: "Export Failed",
          description: "Failed to export logs",
          variant: "destructive",
        })
      }
    },
    [state.logs, toast],
  )

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === "Enter") {
        executeCommand(state.currentCommand)
      } else if (e.key === "ArrowUp") {
        e.preventDefault()
        if (historyIndex < state.commandHistory.length - 1) {
          const newIndex = historyIndex + 1
          setHistoryIndex(newIndex)
          setState((prev) => ({
            ...prev,
            currentCommand: prev.commandHistory[newIndex] || "",
          }))
        }
      } else if (e.key === "ArrowDown") {
        e.preventDefault()
        if (historyIndex > 0) {
          const newIndex = historyIndex - 1
          setHistoryIndex(newIndex)
          setState((prev) => ({
            ...prev,
            currentCommand: prev.commandHistory[newIndex] || "",
          }))
        } else if (historyIndex === 0) {
          setHistoryIndex(-1)
          setState((prev) => ({ ...prev, currentCommand: "" }))
        }
      } else if (e.key === "Tab") {
        e.preventDefault()
        // Simple tab completion for common commands
        const commands = ["help", "filter", "search", "count", "tail", "grep", "clear", "stats", "export"]
        const matches = commands.filter((cmd) => cmd.startsWith(state.currentCommand))
        if (matches.length === 1) {
          setState((prev) => ({ ...prev, currentCommand: matches[0] + " " }))
        }
      }
    },
    [state.currentCommand, state.commandHistory, historyIndex, executeCommand],
  )

  const startStreaming = useCallback(() => {
    setIsStreaming(true)
    streamingInterval.current = setInterval(async () => {
      try {
        const newLog = await TerminalService.streamLogs()
        setState((prev) => ({
          ...prev,
          logs: [newLog, ...prev.logs],
          filteredLogs: [newLog, ...prev.filteredLogs],
        }))

        // Add streaming notification
        const streamCommand: TerminalCommand = {
          id: `stream-${Date.now()}`,
          command: "stream",
          timestamp: new Date().toISOString(),
          output: `[${new Date(newLog.timestamp).toLocaleString()}] [${newLog.source.toUpperCase()}] [${newLog.level.toUpperCase()}] ${newLog.message}`,
        }
        setCommands((prev) => [...prev, streamCommand])
      } catch (error) {
        console.error("Streaming error:", error)
      }
    }, 3000)
  }, [])

  const stopStreaming = useCallback(() => {
    setIsStreaming(false)
    if (streamingInterval.current) {
      clearInterval(streamingInterval.current)
    }
  }, [])

  const getLogColor = (level: string): string => {
    switch (level) {
      case "critical":
        return "text-destructive font-semibold"
      case "error":
        return "text-destructive"
      case "warning":
        return "text-orange-500 dark:text-orange-400"
      case "info":
        return "text-blue-600 dark:text-blue-400"
      default:
        return "text-muted-foreground"
    }
  }

  const getSourceColor = (source: string): string => {
    switch (source) {
      case "nginx":
        return "bg-green-600 dark:bg-green-700"
      case "asterisk":
        return "bg-blue-600 dark:bg-blue-700"
      case "pm2":
        return "bg-purple-600 dark:bg-purple-700"
      default:
        return "bg-gray-600"
    }
  }

  useEffect(() => {
    loadLogs()
    return () => {
      if (streamingInterval.current) {
        clearInterval(streamingInterval.current)
      }
    }
  }, [loadLogs])

  useEffect(() => {
    scrollToBottom()
  }, [commands, scrollToBottom])

  useEffect(() => {
    // Focus input when component mounts
    if (inputRef.current) {
      inputRef.current.focus()
    }
  }, [])

  return (
    <div className={`${className} ${isFullscreen ? "fixed inset-0 z-50" : ""}`}>
      <div className="bg-card text-foreground font-mono text-sm rounded-lg overflow-hidden border shadow-lg relative">
        {/* Terminal Header */}
        <div className="bg-muted/50 px-4 py-3 flex items-center justify-between border-b relative">
          <div className="flex items-center gap-3">
            <Terminal className="h-5 w-5 text-primary" />
            <span className="text-foreground font-semibold tracking-wide text-base">Error Log Terminal</span>
            <Badge variant="secondary" className="text-xs">
              {state.logs.length} logs
            </Badge>
            {isStreaming && (
              <Badge variant="destructive" className="text-xs">
                ● Live
              </Badge>
            )}
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={isStreaming ? stopStreaming : startStreaming}
              className="h-8"
            >
              {isStreaming ? <Pause className="h-4 w-4 mr-1" /> : <Play className="h-4 w-4 mr-1" />}
              {isStreaming ? "Stop" : "Stream"}
            </Button>

            <Button 
              variant="outline" 
              size="sm" 
              onClick={loadLogs}
              className="h-8"
            >
              <RotateCcw className="h-4 w-4 mr-1" />
              Refresh
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={() => setAutoScroll(!autoScroll)}
              className="h-8"
            >
              <Settings className="h-4 w-4 mr-1" />
              {autoScroll ? "Auto" : "Manual"}
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsFullscreen(!isFullscreen)}
              className="h-8"
            >
              {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
            </Button>
          </div>
        </div>

        {/* Terminal Output */}
        <div
          ref={outputRef}
          className="h-[600px] overflow-y-auto p-4 bg-background/50 backdrop-blur-sm relative"
          style={{ scrollBehavior: autoScroll ? "smooth" : "auto" }}
        >
          {state.isLoading && (
            <div className="text-muted-foreground animate-pulse flex items-center gap-2">
              <span className="inline-block w-2 h-2 bg-primary rounded-full animate-ping"></span>
              <span className="font-medium">Loading error logs from servers...</span>
            </div>
          )}

          {state.error && (
            <div className="text-destructive mb-2 p-3 border border-destructive/30 bg-destructive/10 rounded">
              <span className="font-semibold">[ERROR]</span> {state.error}
            </div>
          )}

          {commands.map((cmd) => (
            <div key={cmd.id} className="mb-3 animate-fadeIn">
              {cmd.command !== "system" && cmd.command !== "stream" && (
                <div className="text-foreground flex items-center gap-2 mb-1">
                  <span className="text-muted-foreground font-medium">terminal</span>
                  <span className="text-muted-foreground">$</span>
                  <span className="text-primary font-medium">{cmd.command}</span>
                </div>
              )}

              {cmd.output && (
                <div className="whitespace-pre-wrap text-muted-foreground ml-0 leading-relaxed">
                  {cmd.output.split("\n").map((line, i) => {
                    // Check if this is a log line with timestamp
                    const logMatch = line.match(/^\[(.*?)\] \[(.*?)\] (?:\[(.*?)\] )?(.*)$/)
                    if (logMatch) {
                      const [, timestamp, source, level, message] = logMatch
                      return (
                        <div key={i} className="flex items-start gap-2 py-1.5 px-2 hover:bg-muted/50 rounded border-l-2 border-transparent hover:border-primary/30 transition-all group">
                          <span className="text-muted-foreground text-xs shrink-0 font-mono">
                            {new Date(timestamp).toLocaleTimeString()}
                          </span>
                          <Badge className={`${getSourceColor(source.toLowerCase())} text-white text-xs shrink-0 font-medium`}>
                            {source}
                          </Badge>
                          {level && (
                            <span className={`${getLogColor(level.toLowerCase())} text-xs shrink-0 font-semibold uppercase`}>
                              [{level}]
                            </span>
                          )}
                          <span className="text-foreground/80 break-all group-hover:text-foreground transition-colors">{message}</span>
                        </div>
                      )
                    }
                    return (
                      <div key={i} className="text-foreground/90 leading-relaxed">
                        {line}
                      </div>
                    )
                  })}
                </div>
              )}

              {cmd.error && (
                <div className="text-destructive ml-0 p-2 border border-destructive/30 bg-destructive/10 rounded font-medium">
                  [ERROR] {cmd.error}
                </div>
              )}
            </div>
          ))}

          {/* Cursor */}
          <div className="flex items-center gap-2 mt-2">
            <span className="text-muted-foreground font-medium">terminal</span>
            <span className="text-muted-foreground">$</span>
            <span className="ml-1 inline-block w-2 h-4 bg-primary animate-pulse"></span>
          </div>
        </div>

        {/* Terminal Input */}
        <div className="bg-muted/50 px-4 py-3 border-t relative">
          <div className="flex items-center gap-2 relative">
            <span className="text-muted-foreground shrink-0 font-medium">terminal</span>
            <span className="text-muted-foreground">$</span>
            <Input
              ref={inputRef}
              value={state.currentCommand}
              onChange={(e) => setState((prev) => ({ ...prev, currentCommand: e.target.value }))}
              onKeyDown={handleKeyDown}
              className="bg-transparent border-none text-foreground font-mono focus:ring-0 focus:outline-none p-0 placeholder:text-muted-foreground/50"
              placeholder="Type a command... (try 'help' or 'stats')"
              autoComplete="off"
            />
          </div>

          <div className="text-xs text-muted-foreground mt-2 flex items-center gap-4">
            <span className="flex items-center gap-1">
              <kbd className="px-1.5 py-0.5 bg-muted border border-border rounded">Tab</kbd>
              <span>autocomplete</span>
            </span>
            <span className="flex items-center gap-1">
              <kbd className="px-1.5 py-0.5 bg-muted border border-border rounded">↑↓</kbd>
              <span>history</span>
            </span>
            <span className="flex items-center gap-1">
              <kbd className="px-1.5 py-0.5 bg-muted border border-border rounded">Enter</kbd>
              <span>execute</span>
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}

