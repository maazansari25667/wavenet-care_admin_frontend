
"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Activity,
  Server,
  Phone,
  Database,
  Users
} from "lucide-react"
import axiosClient from "@/lib/axiosClient" // ← Your Axios instance here!

type ServiceStatus = {
  name: string
  status: "operational" | "degraded" | "incident" | "unknown"
  icon: keyof typeof iconMap
  description: string
  lastUpdated: string
  message?: string
}

const iconMap = {
  Phone,
  Server,
  Database,
  Activity,
  Users
}

export function SystemStatusOverview() {
  const [services, setServices] = useState<ServiceStatus[]>([])

  useEffect(() => {
    async function fetchStatus() {
      try {
        const response = await axiosClient.get("/system-manager/core-status")
        setServices(response.data)
      } catch (error) {
        console.error("Failed to fetch system status 😿:", error)
      }
    }

    fetchStatus()
    const interval = setInterval(fetchStatus, 10_000) // update every 10s

    return () => clearInterval(interval)
  }, [])

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "operational":
        return <CheckCircle2 className="h-5 w-5 text-green-500" />
      case "degraded":
        return <AlertTriangle className="h-5 w-5 text-yellow-500" />
      case "incident":
        return <XCircle className="h-5 w-5 text-red-500" />
      default:
        return <Activity className="h-5 w-5 text-gray-500" />
    }
  }

  const getStatusText = (status: string) => {
    switch (status) {
      case "operational":
        return "Operational"
      case "degraded":
        return "Degraded Performance"
      case "incident":
        return "Incident Reported"
      default:
        return "Unknown"
    }
  }

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
      {services.map((service) => {
        const Icon = iconMap[service.icon] || Activity
        return (
          <Card key={service.name}>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">{service.name}</CardTitle>
              <Icon className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="flex items-center space-x-2">
                {getStatusIcon(service.status)}
                <span className="font-medium">{getStatusText(service.status)}</span>
              </div>
              <p className="text-xs text-muted-foreground mt-1">{service.description}</p>
              {service.message && (
                <p className="text-xs mt-2 font-medium text-yellow-600 dark:text-yellow-400">
                  {service.message}
                </p>
              )}
              <p className="text-xs text-muted-foreground mt-2">
                Last updated: {new Date(service.lastUpdated).toTimeString()}
              </p>
            </CardContent>
          </Card>
        )
      })}
    </div>
  )
}

