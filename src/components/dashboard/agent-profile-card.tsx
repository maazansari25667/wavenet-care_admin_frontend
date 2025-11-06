
"use client"

import { motion } from "framer-motion"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { Phone, Clock, Activity } from "lucide-react"
import type { AgentStatus } from "@/types/agent-status-types"
import { cn } from "@/lib/utils"
import { useState } from "react"
import { AgentMonitorModal } from "./agent-monitor-modal"
import { Button } from "@/components/ui/button"
import { useWebPhone } from "@/context/WebPhoneContext"

interface AgentProfileCardProps {
  agent: AgentStatus
}

const statusColors = {
  available: "bg-green-500",
  busy: "bg-red-500",
  ringing: "bg-yellow-500",
  offline: "bg-gray-500",
  break: "bg-orange-500",
  communicating: "bg-blue-500",
}

const statusLabels = {
  available: "Available",
  busy: "Busy",
  ringing: "Ringing",
  offline: "Offline",
  break: "On Break",
  communicating: "In Call",
}

export function AgentProfileCard({ agent }: AgentProfileCardProps) {
  const isActive = agent.status === "communicating"

  const { ua, } = useWebPhone()
  const intensity = agent.currentCall?.intensity || 50
  const [isMonitorOpen, setIsMonitorOpen] = useState(false)

  // Animation variants for communication status
  const pulseVariants = {
    pulse: {
      scale: [1, 1.1, 1],
      opacity: [0.7, 1, 0.7],
      transition: {
        duration: 1.5,
        repeat: Number.POSITIVE_INFINITY,
        ease: "easeInOut",
      },
    },
  }

  const expandVariants = {
    expand: {
      scale: [1, 1.3 + intensity / 200, 1],
      opacity: [0.3, 0.1, 0.3],
      transition: {
        duration: 2 + intensity / 50,
        repeat: Number.POSITIVE_INFINITY,
        ease: "easeInOut",
      },
    },
  }

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins}:${secs.toString().padStart(2, "0")}`
  }

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
  }

  return (
    <Card className="relative overflow-hidden hover:shadow-lg transition-shadow duration-300">
      <CardContent className="p-6">
        <div className="flex flex-col items-center space-y-4">
          {/* Profile Image with Animation */}
          <div className="relative">
            {/* Outer expanding circle for communication */}

            {/* Inner pulsing circle for communication */}
            {/* {isActive && ( */}
            {/*   <motion.div */}
            {/*     className="absolute inset-0 rounded-full bg-blue-400" */}
            {/*     style={{ */}
            {/*       width: "68px", */}
            {/*       height: "68px", */}
            {/*       left: "-2px", */}
            {/*       top: "-2px", */}
            {/*     }} */}
            {/*     variants={pulseVariants} */}
            {/*     animate="pulse" */}
            {/*   /> */}
            {/* )} */}

            {/* Profile Avatar */}
            <Avatar className="w-16 h-16 border-2 border-white relative z-10">
              <AvatarImage
                src={
                  agent.profileImage ||
                  agent.user?.profilePicture ||
                  `/placeholder.svg?height=64&width=64&query=${agent.name || "agent"}`
                }
                alt={agent.name}
              />
              <AvatarFallback className="text-sm font-semibold">{getInitials(agent.name)}</AvatarFallback>
            </Avatar>

            {/* Status indicator dot */}
            <div
              className={cn(
                "absolute bottom-0 right-0 w-4 h-4 rounded-full border-2 border-white z-20",
                statusColors[agent.status],
              )}
            />
          </div>

          {/* Agent Info */}
          <div className="text-center space-y-2">
            <h3 className="font-semibold text-lg">{agent.name}</h3>
            <Badge variant="secondary" className={cn("text-white", statusColors[agent.status])}>
              {statusLabels[agent.status]}
            </Badge>
            <p className="text-sm text-muted-foreground">Ext: {agent.extension || agent.user?.phoneNumber || "N/A"}</p>
            <p className="text-xs text-muted-foreground">{agent.department || "General"}</p>
          </div>

          {/* Call Information */}
          {isActive && agent.currentCall && (
            <motion.div
              className="w-full p-3 bg-blue-50 rounded-lg border border-blue-200"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
            >
              <div className="flex items-center justify-between text-sm">
                <div className="flex items-center space-x-2">
                  <Phone className="w-4 h-4 text-blue-600" />
                  <span className="font-medium">{agent.currentCall.phoneNumber}</span>
                </div>
                <Badge variant="outline" className="text-xs">
                  {agent.currentCall.callType}
                </Badge>
              </div>
              <div className="flex items-center space-x-2 mt-2 text-xs text-muted-foreground">
                <Clock className="w-3 h-3" />
                <span>{formatDuration(agent.currentCall.duration)}</span>
              </div>
            </motion.div>
          )}

          {/* Agent Stats */}
          <div className="w-full grid grid-cols-2 gap-4 text-center">
            <div className="space-y-1">
              <div className="text-lg font-bold text-blue-600">{agent.totalCallsToday || 0}</div>
              <div className="text-xs text-muted-foreground">Calls Today</div>
            </div>
            <div className="space-y-1">
              <div className="text-lg font-bold text-green-600">{formatDuration(agent.avgCallDuration || 0)}</div>
              <div className="text-xs text-muted-foreground">Avg Duration</div>
            </div>
          </div>

          {/* Monitor Button */}
          <Button
            variant="outline"
            size="sm"
            className="w-full mt-4 bg-transparent"
            onClick={() => setIsMonitorOpen(true)}
          >
            <Activity className="w-4 h-4 mr-2" />
            Monitor
          </Button>

          {/* Monitor Modal */}
          <AgentMonitorModal agent={agent} isOpen={isMonitorOpen} onClose={() => setIsMonitorOpen(false)} />
        </div>
      </CardContent>
    </Card>
  )
}

