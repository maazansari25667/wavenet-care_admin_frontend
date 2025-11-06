
"use client"

import { useState, useEffect } from "react"
import { motion } from "framer-motion"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { Alert, AlertDescription } from "@/components/ui/alert"
import {
  Phone,
  Clock,
  Mail,
  Building,
  Hash,
  Activity,
  PhoneCall,
  Timer,
  TrendingUp,
  Users,
  X,
  Wifi,
  WifiOff,
  PhoneOff,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { useAgentMonitor } from "@/hooks/useAgentSocket"
import { AgentStatus } from "../../../types/agent-status-type"
import { UserFormData } from "@/lib/user-form-schemas"
import axiosClient from "@/lib/axiosClient"
import { useWebPhone } from "@/context/WebPhoneContext"

interface AgentMonitorModalProps {
  agent: AgentStatus | null
  isOpen: boolean
  onClose: () => void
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

export function AgentMonitorModal({ agent: initialAgent, isOpen, onClose }: AgentMonitorModalProps) {
  const { agent: realtimeAgent, isConnected } = useAgentMonitor(isOpen ? initialAgent?.id || null : null)
  const { hangUp } = useWebPhone()
  const [currentAgent, setCurrentAgent] = useState<AgentStatus | null>(initialAgent)
  const [spy, setSpy] = useState(false)
  const userJson = localStorage.getItem("user");
  if (!userJson) {
    window.location.href = "login"
    return;
  }

  const user: UserFormData = JSON.parse(userJson);

  // Use real-time agent data when available, fallback to initial agent
  useEffect(() => {
    if (realtimeAgent) {
      console.log(realtimeAgent.status)
      setCurrentAgent(realtimeAgent)
    } else if (initialAgent) {
      setCurrentAgent(initialAgent)
    }
  }, [realtimeAgent, initialAgent])

  if (!currentAgent) return null

  const isActive = currentAgent.status === "communicating"
  const intensity = currentAgent.currentCall?.intensity || 50

  // Enhanced animation variants for the modal (larger scale)
  const pulseVariants = {
    pulse: {
      scale: [1, 1.15, 1],
      opacity: [0.6, 1, 0.6],
      transition: {
        duration: 1.2,
        repeat: Number.POSITIVE_INFINITY,
        ease: "easeInOut",
      },
    },
  }

  const expandVariants = {
    expand: {
      scale: [1, 1.4 + intensity / 150, 1],
      opacity: [0.4, 0.1, 0.4],
      transition: {
        duration: 1.8 + intensity / 40,
        repeat: Number.POSITIVE_INFINITY,
        ease: "easeInOut",
      },
    },
  }

  const formatDuration = (seconds: number) => {
    const hours = Math.floor(seconds / 3600)
    const mins = Math.floor((seconds % 3600) / 60)
    const secs = seconds % 60

    if (hours > 0) {
      return `${hours}:${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`
    }
    return `${mins}:${secs.toString().padStart(2, "0")}`
  }
  const monitorAgent = () => {
    if (!initialAgent) return;
    axiosClient.get(`system-manager/spy`, {
      params: {
        account: initialAgent.id,
        spyaccount: user.sipUser
      }
    })
    setSpy(true)
  }
  const stopSpying = () => {
    setSpy(false)
    hangUp()
  }

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
  }

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Activity className="w-5 h-5" />
              <span>Agent Monitor</span>
            </div>
            <div className="flex items-center space-x-2">
              {isConnected ? (
                <div className="flex items-center space-x-1 text-green-600">
                  <Wifi className="w-4 h-4" />
                  <span className="text-xs">Live</span>
                </div>
              ) : (
                <div className="flex items-center space-x-1 text-red-600">
                  <WifiOff className="w-4 h-4" />
                  <span className="text-xs">Offline</span>
                </div>
              )}
            </div>
          </DialogTitle>
        </DialogHeader>

        {!isConnected && (
          <Alert className="mb-4">
            <WifiOff className="h-4 w-4" />
            <AlertDescription>
              Real-time connection lost. Displaying last known status. Attempting to reconnect...
            </AlertDescription>
          </Alert>
        )}

        <div className="space-y-6">
          {/* Agent Profile Section */}
          <div className="flex flex-col  items-center space-y-4 p-6 bg-black rounded-lg">
            {/* Enhanced Profile Image with Animation */}
            <div className="relative">
              {/* Outer expanding circle for communication */}
              {/* {isActive && ( */}
              {/*   <motion.div */}
              {/*     className="absolute inset-0 rounded-full border-3 border-blue-400" */}
              {/*     style={{ */}
              {/*       width: "140px", */}
              {/*       height: "140px", */}
              {/*       left: "-14px", */}
              {/*       top: "-14px", */}
              {/*     }} */}
              {/*     variants={expandVariants} */}
              {/*     animate="expand" */}
              {/*   /> */}
              {/* )} */}

              {/* Inner pulsing circle for communication */}
              {/* {isActive && ( */}
              {/*   <motion.div */}
              {/*     className="absolute inset-0 rounded-full bg-blue-400" */}
              {/*     style={{ */}
              {/*       width: "116px", */}
              {/*       height: "116px", */}
              {/*       left: "-2px", */}
              {/*       top: "-2px", */}
              {/*     }} */}
              {/*     variants={pulseVariants} */}
              {/*     animate="pulse" */}
              {/*   /> */}
              {/* )} */}

              {/* Profile Avatar - Larger for modal */}
              <Avatar className="w-28 h-28 border-4 border-white relative z-10 shadow-lg">
                <AvatarImage
                  src={
                    currentAgent.profileImage ||
                    currentAgent.user?.profilePicture ||
                    `/placeholder.svg?height=112&width=112&query=${currentAgent.name || "agent"}`
                  }
                  alt={currentAgent.name}
                />
                <AvatarFallback className="text-2xl font-bold">{getInitials(currentAgent.name)}</AvatarFallback>
              </Avatar>

              {/* Status indicator dot - Larger */}
              <div
                className={cn(
                  "absolute bottom-2 right-2 w-6 h-6 rounded-full border-4 border-white z-20 shadow-md",
                  statusColors[currentAgent.status],
                )}
              />
            </div>

            {/* Agent Basic Info */}
            <div className="text-center space-y-3">
              <h2 className="text-2xl font-bold">{currentAgent.name}</h2>
              <Badge
                variant="secondary"
                className={cn("text-white px-4 py-1 text-sm", statusColors[currentAgent.status])}
              >
                {statusLabels[currentAgent.status]}
              </Badge>
            </div>
          </div>

          {/* Current Call Information */}
          {isActive && currentAgent.currentCall && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="p-6 bg-black border border-blue-200 rounded-lg"
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-blue-900 flex items-center space-x-2">
                  <Phone className="w-5 h-5" />
                  <span>Active Call</span>
                </h3>
                <Badge variant="outline" className="bg-blue-100 text-blue-900">
                  {currentAgent.currentCall.callType.toUpperCase()}
                </Badge>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-1 gap-4">
                {/* <div className="space-y-2"> */}
                {/*   <div className="flex items-center space-x-2 text-sm"> */}
                {/*     <Phone className="w-4 h-4 text-blue-600" /> */}
                {/*     <span className="font-medium">{currentAgent.currentCall.phoneNumber}</span> */}
                {/*   </div> */}
                {/*   <div className="flex items-center space-x-2 text-sm"> */}
                {/*     <Timer className="w-4 h-4 text-blue-600" /> */}
                {/*     <span>Duration: {formatDuration(currentAgent.currentCall.duration)}</span> */}
                {/*   </div> */}
                {/* </div> */}
                <div className="space-y-2">
                  <div className="flex items-center space-x-2 text-sm">
                    <Activity className="w-4 h-4 text-blue-600" />
                    <span>Intensity: {Math.round(currentAgent.currentCall.intensity)}%</span>
                  </div>
                  <div className="w-full bg-blue-200 rounded-full h-2">
                    <motion.div
                      className="bg-blue-600 h-2 rounded-full"
                      initial={{ width: 0 }}
                      animate={{ width: `${currentAgent.currentCall.intensity}%` }}
                      transition={{ duration: 0.5 }}
                    />
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {/* Agent Details */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Contact Information */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center space-x-2">
                  <Users className="w-5 h-5" />
                  <span>Contact Info</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center space-x-3">
                  <Mail className="w-4 h-4 text-muted-foreground" />
                  <span className="text-sm">{currentAgent.email || currentAgent.user?.name || "N/A"}</span>
                </div>
                <div className="flex items-center space-x-3">
                  <Hash className="w-4 h-4 text-muted-foreground" />
                  <span className="text-sm">
                    Extension: N/A {/* {currentAgent.extension || currentAgent.user?.phoneNumber || "N/A"} */}
                  </span>
                </div>
                <div className="flex items-center space-x-3">
                  <Building className="w-4 h-4 text-muted-foreground" />
                  <span className="text-sm">{currentAgent.department || "General"}</span>
                </div>
                {currentAgent.lastActivity && (
                  <div className="flex items-center space-x-3">
                    <Clock className="w-4 h-4 text-muted-foreground" />
                    <span className="text-sm">Last Activity: {formatTime(currentAgent.lastActivity)}</span>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Performance Stats */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center space-x-2">
                  <TrendingUp className="w-5 h-5" />
                  <span>Today's Stats</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">Total Calls</span>
                  <span className="text-lg font-bold text-blue-600">{currentAgent.totalCallsToday || 0}</span>
                </div>
                <Separator />
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">Avg Duration</span>
                  <span className="text-lg font-bold text-green-600">
                    {formatDuration(currentAgent.avgCallDuration || 0)}
                  </span>
                </div>
                <Separator />
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">Status</span>
                  <Badge variant="outline" className={cn("text-white", statusColors[currentAgent.status])}>
                    {statusLabels[currentAgent.status]}
                  </Badge>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Action Buttons */}
          <div className="flex justify-end space-x-3 pt-4 border-t">
            <Button variant="outline" onClick={onClose}>
              <X className="w-4 h-4 mr-2" />
              Close Monitor
            </Button>
            {!spy ? (
              <Button onClick={monitorAgent} disabled={currentAgent.status !== "communicating"} >
                <PhoneCall className="w-4 h-4 mr-2" />
                Call Agent
              </Button>
            ) : <Button variant={"destructive"} onClick={stopSpying} >
              <PhoneOff className="w-4 h-4 mr-2" />
              Hang Up
            </Button>
            }
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

