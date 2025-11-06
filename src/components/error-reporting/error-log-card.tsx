"use client"

import type { ErrorLog } from "@/types/error-log-types"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  AlertTriangle,
  Info,
  AlertCircle,
  XCircle,
  Server,
  Phone,
  Settings,
  ChevronDown,
  ChevronUp,
  Copy,
} from "lucide-react"
import { useState } from "react"
import { cn } from "@/lib/utils"
import { useToast } from "@/hooks/use-toast"

interface ErrorLogCardProps {
  log: ErrorLog
  className?: string
}

const getLevelIcon = (level: string) => {
  switch (level) {
    case "critical":
      return <XCircle className="h-4 w-4" />
    case "error":
      return <AlertCircle className="h-4 w-4" />
    case "warning":
      return <AlertTriangle className="h-4 w-4" />
    case "info":
      return <Info className="h-4 w-4" />
    default:
      return <Info className="h-4 w-4" />
  }
}

const getSourceIcon = (source: string) => {
  switch (source) {
    case "nginx":
      return <Server className="h-4 w-4" />
    case "asterisk":
      return <Phone className="h-4 w-4" />
    case "pm2":
      return <Settings className="h-4 w-4" />
    default:
      return <Server className="h-4 w-4" />
  }
}

const getLevelColor = (level: string) => {
  switch (level) {
    case "critical":
      return "bg-red-100 text-red-800 border-red-200"
    case "error":
      return "bg-red-50 text-red-700 border-red-100"
    case "warning":
      return "bg-yellow-50 text-yellow-700 border-yellow-100"
    case "info":
      return "bg-blue-50 text-blue-700 border-blue-100"
    default:
      return "bg-gray-50 text-gray-700 border-gray-100"
  }
}

const getSourceColor = (source: string) => {
  switch (source) {
    case "nginx":
      return "bg-green-50 text-green-700 border-green-100"
    case "asterisk":
      return "bg-purple-50 text-purple-700 border-purple-100"
    case "pm2":
      return "bg-orange-50 text-orange-700 border-orange-100"
    default:
      return "bg-gray-50 text-gray-700 border-gray-100"
  }
}

export function ErrorLogCard({ log, className }: ErrorLogCardProps) {
  const [isExpanded, setIsExpanded] = useState(false)
  const { toast } = useToast()

  const formatTimestamp = (timestamp: string) => {
    return new Date(timestamp).toLocaleString()
  }

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text)
    toast({
      title: "Copied to clipboard",
      description: "Log details have been copied to your clipboard.",
    })
  }

  const hasAdditionalInfo = log.details || log.stackTrace || log.userId

  return (
    <Card className={cn("transition-all duration-200 hover:shadow-md", className)}>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <div className="flex items-center gap-2">
              {getLevelIcon(log.level)}
              <Badge variant="outline" className={cn("text-xs font-medium", getLevelColor(log.level))}>
                {log.level.toUpperCase()}
              </Badge>
            </div>

            <div className="flex items-center gap-2">
              {getSourceIcon(log.source)}
              <Badge variant="outline" className={cn("text-xs font-medium", getSourceColor(log.source))}>
                {log.source.toUpperCase()}
              </Badge>
            </div>

            {log.component && (
              <Badge variant="secondary" className="text-xs">
                {log.component}
              </Badge>
            )}
          </div>

          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <span>{formatTimestamp(log.timestamp)}</span>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => copyToClipboard(JSON.stringify(log, null, 2))}
              className="h-8 w-8 p-0"
            >
              <Copy className="h-3 w-3" />
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="pt-0">
        <div className="space-y-3">
          <div className="flex items-start gap-3">
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-foreground leading-relaxed">{log.message}</p>
            </div>
          </div>

          {log.ip && (
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <span className="font-medium">IP:</span>
              <code className="bg-muted px-1.5 py-0.5 rounded text-xs">{log.ip}</code>
            </div>
          )}

          {hasAdditionalInfo && (
            <div className="pt-2 border-t">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setIsExpanded(!isExpanded)}
                className="h-8 px-2 text-xs text-muted-foreground hover:text-foreground"
              >
                {isExpanded ? (
                  <>
                    <ChevronUp className="h-3 w-3 mr-1" />
                    Hide Details
                  </>
                ) : (
                  <>
                    <ChevronDown className="h-3 w-3 mr-1" />
                    Show Details
                  </>
                )}
              </Button>

              {isExpanded && (
                <div className="mt-3 space-y-3 text-xs">
                  {log.userId && (
                    <div>
                      <span className="font-medium text-muted-foreground">User ID:</span>
                      <code className="ml-2 bg-muted px-1.5 py-0.5 rounded">{log.userId}</code>
                    </div>
                  )}

                  {log.details && (
                    <div>
                      <span className="font-medium text-muted-foreground">Details:</span>
                      <p className="mt-1 text-muted-foreground leading-relaxed">{log.details}</p>
                    </div>
                  )}

                  {log.stackTrace && (
                    <div>
                      <span className="font-medium text-muted-foreground">Stack Trace:</span>
                      <pre className="mt-1 bg-muted p-2 rounded text-xs overflow-x-auto whitespace-pre-wrap">
                        {log.stackTrace}
                      </pre>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}

