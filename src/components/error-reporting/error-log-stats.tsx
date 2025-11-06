"use client"

import type { ErrorLogStats } from "@/types/error-log-types"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Server, Phone, Settings, AlertTriangle, Info, AlertCircle, XCircle, TrendingUp, Activity } from "lucide-react"
import { cn } from "@/lib/utils"

interface ErrorLogStatsProps {
  stats: ErrorLogStats
  isLoading?: boolean
  className?: string
}

export function ErrorLogStatsComponent({ stats, isLoading = false, className }: ErrorLogStatsProps) {
  if (isLoading) {
    return (
      <div className={cn("grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4", className)}>
        {[...Array(8)].map((_, i) => (
          <Card key={i} className="animate-pulse">
            <CardHeader className="pb-2">
              <div className="h-4 bg-muted rounded w-3/4"></div>
            </CardHeader>
            <CardContent>
              <div className="h-8 bg-muted rounded w-1/2 mb-2"></div>
              <div className="h-3 bg-muted rounded w-full"></div>
            </CardContent>
          </Card>
        ))}
      </div>
    )
  }

  const sourceStats = [
    {
      name: "Nginx",
      value: stats.bySource.nginx,
      icon: Server,
      color: "text-green-600",
      bgColor: "bg-green-50",
      borderColor: "border-green-200",
    },
    {
      name: "Asterisk",
      value: stats.bySource.asterisk,
      icon: Phone,
      color: "text-purple-600",
      bgColor: "bg-purple-50",
      borderColor: "border-purple-200",
    },
    {
      name: "PM2",
      value: stats.bySource.pm2,
      icon: Settings,
      color: "text-orange-600",
      bgColor: "bg-orange-50",
      borderColor: "border-orange-200",
    },
  ]

  const levelStats = [
    {
      name: "Critical",
      value: stats.byLevel.critical,
      icon: XCircle,
      color: "text-red-600",
      bgColor: "bg-red-50",
      borderColor: "border-red-200",
    },
    {
      name: "Error",
      value: stats.byLevel.error,
      icon: AlertCircle,
      color: "text-red-500",
      bgColor: "bg-red-50",
      borderColor: "border-red-100",
    },
    {
      name: "Warning",
      value: stats.byLevel.warning,
      icon: AlertTriangle,
      color: "text-yellow-600",
      bgColor: "bg-yellow-50",
      borderColor: "border-yellow-200",
    },
    {
      name: "Info",
      value: stats.byLevel.info,
      icon: Info,
      color: "text-blue-600",
      bgColor: "bg-blue-50",
      borderColor: "border-blue-200",
    },
  ]

  return (
    <div className={cn("space-y-6", className)}>
      {/* Total Stats */}
      <Card className="border-2 border-primary/20">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Activity className="h-5 w-5 text-primary" />
            Total Error Logs
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-4">
            <div className="text-3xl font-bold text-primary">{stats.total.toLocaleString()}</div>
            <Badge variant="secondary" className="text-sm">
              <TrendingUp className="h-3 w-3 mr-1" />
              All Time
            </Badge>
          </div>
        </CardContent>
      </Card>

      {/* Source Statistics */}
      <div>
        <h3 className="text-sm font-medium text-muted-foreground mb-3">By Source</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {sourceStats.map((stat) => {
            const Icon = stat.icon
            const percentage = stats.total > 0 ? ((stat.value / stats.total) * 100).toFixed(1) : "0"

            return (
              <Card key={stat.name} className={cn("border-2", stat.borderColor)}>
                <CardHeader className="pb-2">
                  <CardTitle className="flex items-center gap-2 text-sm font-medium">
                    <div className={cn("p-1.5 rounded", stat.bgColor)}>
                      <Icon className={cn("h-4 w-4", stat.color)} />
                    </div>
                    {stat.name}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center justify-between">
                    <div className={cn("text-2xl font-bold", stat.color)}>{stat.value.toLocaleString()}</div>
                    <Badge variant="outline" className="text-xs">
                      {percentage}%
                    </Badge>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      </div>

      {/* Level Statistics */}
      <div>
        <h3 className="text-sm font-medium text-muted-foreground mb-3">By Severity Level</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {levelStats.map((stat) => {
            const Icon = stat.icon
            const percentage = stats.total > 0 ? ((stat.value / stats.total) * 100).toFixed(1) : "0"

            return (
              <Card key={stat.name} className={cn("border-2", stat.borderColor)}>
                <CardHeader className="pb-2">
                  <CardTitle className="flex items-center gap-2 text-sm font-medium">
                    <div className={cn("p-1.5 rounded", stat.bgColor)}>
                      <Icon className={cn("h-4 w-4", stat.color)} />
                    </div>
                    {stat.name}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center justify-between">
                    <div className={cn("text-xl font-bold", stat.color)}>{stat.value.toLocaleString()}</div>
                    <Badge variant="outline" className="text-xs">
                      {percentage}%
                    </Badge>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      </div>
    </div>
  )
}

