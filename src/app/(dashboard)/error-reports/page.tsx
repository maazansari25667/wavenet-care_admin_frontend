
"use client"

import { TerminalInterface } from "@/components/terminal/terminal-interface"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Terminal, Server, Zap, Settings, AlertTriangle, Activity } from "lucide-react"

export default function TerminalPage() {
  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Page Header - Professional styling */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight flex items-center gap-3">
            <Terminal className="h-8 w-8 text-primary" />
            Terminal Error Logs
          </h1>
          <p className="text-muted-foreground mt-2 flex items-center gap-2">
            <Activity className="h-4 w-4" />
            Real-time monitoring of Nginx, Asterisk, and PM2 error logs
          </p>
        </div>
        <Badge variant="outline" className="text-sm px-3 py-1">
          <AlertTriangle className="h-4 w-4 mr-2" />
          Live Monitoring
        </Badge>
      </div>

      {/* Quick Info Cards - Professional styling */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <Card className="hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Nginx Logs</CardTitle>
            <Server className="h-5 w-5 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">Web Server</div>
            <p className="text-xs text-muted-foreground mt-1">HTTP errors, SSL issues, upstream failures</p>
            <Badge variant="secondary" className="mt-3 font-mono text-xs">
              filter nginx
            </Badge>
          </CardContent>
        </Card>

        <Card className="hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Asterisk Logs</CardTitle>
            <Zap className="h-5 w-5 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">VoIP System</div>
            <p className="text-xs text-muted-foreground mt-1">SIP registration, RTP timeouts, codec issues</p>
            <Badge variant="secondary" className="mt-3 font-mono text-xs">
              filter asterisk
            </Badge>
          </CardContent>
        </Card>

        <Card className="hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">PM2 Logs</CardTitle>
            <Settings className="h-5 w-5 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">Process Manager</div>
            <p className="text-xs text-muted-foreground mt-1">App crashes, memory issues, restart failures</p>
            <Badge variant="secondary" className="mt-3 font-mono text-xs">
              filter pm2
            </Badge>
          </CardContent>
        </Card>
      </div>

      {/* Terminal Interface - Main Feature */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Terminal className="h-5 w-5" />
            Interactive Terminal
          </CardTitle>
          <CardDescription>
            Use terminal commands to filter, search, and analyze error logs. Type <code className="text-xs bg-muted px-2 py-0.5 rounded font-mono">help</code> for available commands.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <TerminalInterface />
        </CardContent>
      </Card>

      {/* Command Reference - Professional styling */}
      <Card>
        <CardHeader>
          <CardTitle>Quick Command Reference</CardTitle>
          <CardDescription>Common commands for log analysis</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-3">
              <h4 className="font-semibold text-sm">Filtering & Search</h4>
              <div className="space-y-2">
                <div className="flex items-start gap-3 p-2 rounded-md bg-muted/50 hover:bg-muted transition-colors">
                  <code className="bg-background text-xs px-2 py-1 rounded border font-mono shrink-0">filter nginx</code>
                  <span className="text-sm text-muted-foreground">Show only Nginx logs</span>
                </div>
                <div className="flex items-start gap-3 p-2 rounded-md bg-muted/50 hover:bg-muted transition-colors">
                  <code className="bg-background text-xs px-2 py-1 rounded border font-mono shrink-0">search "error"</code>
                  <span className="text-sm text-muted-foreground">Find logs containing "error"</span>
                </div>
                <div className="flex items-start gap-3 p-2 rounded-md bg-muted/50 hover:bg-muted transition-colors">
                  <code className="bg-background text-xs px-2 py-1 rounded border font-mono shrink-0">grep "timeout"</code>
                  <span className="text-sm text-muted-foreground">Pattern matching search</span>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <h4 className="font-semibold text-sm">Analysis & Stats</h4>
              <div className="space-y-2">
                <div className="flex items-start gap-3 p-2 rounded-md bg-muted/50 hover:bg-muted transition-colors">
                  <code className="bg-background text-xs px-2 py-1 rounded border font-mono shrink-0">stats</code>
                  <span className="text-sm text-muted-foreground">Show log statistics</span>
                </div>
                <div className="flex items-start gap-3 p-2 rounded-md bg-muted/50 hover:bg-muted transition-colors">
                  <code className="bg-background text-xs px-2 py-1 rounded border font-mono shrink-0">count nginx</code>
                  <span className="text-sm text-muted-foreground">Count logs by source</span>
                </div>
                <div className="flex items-start gap-3 p-2 rounded-md bg-muted/50 hover:bg-muted transition-colors">
                  <code className="bg-background text-xs px-2 py-1 rounded border font-mono shrink-0">tail 20</code>
                  <span className="text-sm text-muted-foreground">Show last 20 logs</span>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <h4 className="font-semibold text-sm">Utility Commands</h4>
              <div className="space-y-2">
                <div className="flex items-start gap-3 p-2 rounded-md bg-muted/50 hover:bg-muted transition-colors">
                  <code className="bg-background text-xs px-2 py-1 rounded border font-mono shrink-0">clear</code>
                  <span className="text-sm text-muted-foreground">Clear terminal screen</span>
                </div>
                <div className="flex items-start gap-3 p-2 rounded-md bg-muted/50 hover:bg-muted transition-colors">
                  <code className="bg-background text-xs px-2 py-1 rounded border font-mono shrink-0">export csv</code>
                  <span className="text-sm text-muted-foreground">Export logs to CSV</span>
                </div>
                <div className="flex items-start gap-3 p-2 rounded-md bg-muted/50 hover:bg-muted transition-colors">
                  <code className="bg-background text-xs px-2 py-1 rounded border font-mono shrink-0">help</code>
                  <span className="text-sm text-muted-foreground">Show all commands</span>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <h4 className="font-semibold text-sm">Navigation</h4>
              <div className="space-y-2">
                <div className="flex items-start gap-3 p-2 rounded-md bg-muted/50 hover:bg-muted transition-colors">
                  <kbd className="bg-background text-xs px-2 py-1 rounded border shrink-0">↑/↓</kbd>
                  <span className="text-sm text-muted-foreground">Command history navigation</span>
                </div>
                <div className="flex items-start gap-3 p-2 rounded-md bg-muted/50 hover:bg-muted transition-colors">
                  <kbd className="bg-background text-xs px-2 py-1 rounded border shrink-0">Tab</kbd>
                  <span className="text-sm text-muted-foreground">Auto-complete commands</span>
                </div>
                <div className="flex items-start gap-3 p-2 rounded-md bg-muted/50 hover:bg-muted transition-colors">
                  <kbd className="bg-background text-xs px-2 py-1 rounded border shrink-0">Enter</kbd>
                  <span className="text-sm text-muted-foreground">Execute command</span>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
