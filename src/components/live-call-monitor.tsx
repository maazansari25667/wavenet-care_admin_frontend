
"use client"

import { useState, useEffect } from "react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Separator } from "@/components/ui/separator"
import { Phone, PhoneOff, VolumeX, Clock, User } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { socketService } from "@/lib/socket-service" // adjust import path

interface CallData {
  id: string
  callerId: string
  callerName: string
  status: "active" | "on-hold" | "ringing" | "ended"
  duration: number
  startTime: Date
}

export function LiveCallMonitor() {
  const { toast } = useToast()
  const [calls, setCalls] = useState<CallData[]>([])
  const [isConnected, setIsConnected] = useState(false)

  useEffect(() => {
    let unsubscribes: (() => void)[] = []

    // Connect once
    socketService.connect().then(() => {
      setIsConnected(socketService.isConnected())
      toast({
        title: "Connected",
        description: "Live call monitoring is now active.",
      })

      // === Dialer Events ===
      unsubscribes.push(
        socketService.subscribe("dialer:start", (data: any) => {
          toast({ title: "Dialer Started", description: `${data.name} started predictive dialer` })
        }),

        socketService.subscribe("dialer:stop", (data: any) => {
          toast({ title: "Dialer Stopped", description: `${data.name} stopped: ${data.reason}` })
        }),

        socketService.subscribe("dialer:attempt", (data: any) => {
          setCalls((prev) => [
            ...prev,
            {
              id: data.callLogId,
              callerId: "Unknown",
              callerName: `Lead ${data.leadId}`,
              status: "ringing",
              duration: 0,
              startTime: new Date(),
            },
          ])
        }),

        socketService.subscribe("dialer:dropped", (data: any) => {
          toast({ title: "Dropped Call", description: `Reason: ${data.reason}` })
          setCalls((prev) => prev.filter((c) => c.id !== data.callLogId))
        }),

        socketService.subscribe("dialer:ringing", (data: any) => {
          setCalls((prev) =>
            prev.map((c) =>
              c.id === data.callLogId ? { ...c, status: "ringing" } : c
            )
          )
        }),

        socketService.subscribe("dialer:bridged", (data: any) => {
          setCalls((prev) =>
            prev.map((c) =>
              c.id === data.callLogId
                ? {
                  ...c,
                  status: "active",
                  callerId: data.phoneNumber,
                  callerName: "Client",
                }
                : c
            )
          )
        })
      )
    })

    // Duration ticker for active calls
    const interval = setInterval(() => {
      setCalls((prev) =>
        prev.map((c) =>
          c.status === "active" ? { ...c, duration: c.duration + 1 } : c
        )
      )
    }, 1000)

    return () => {
      unsubscribes.forEach((unsub) => unsub())
      clearInterval(interval)
    }
  }, [toast])

  // === Helpers ===
  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins}:${secs.toString().padStart(2, "0")}`
  }

  const getStatusColor = (status: CallData["status"]) => {
    switch (status) {
      case "active":
        return "bg-green-500"
      case "on-hold":
        return "bg-yellow-500"
      case "ringing":
        return "bg-blue-500"
      default:
        return "bg-gray-500"
    }
  }

  const getStatusText = (status: CallData["status"]) => {
    switch (status) {
      case "active":
        return "Active"
      case "on-hold":
        return "On Hold"
      case "ringing":
        return "Ringing"
      default:
        return "Ended"
    }
  }

  const handleMuteCall = (callId: string) => {
    toast({
      title: "Call muted",
      description: `Call ${callId} has been muted.`,
    })
    // optional: socketService.emit("call:mute", { callId })
  }

  const handleEndCall = (callId: string) => {
    setCalls((prevCalls) => prevCalls.filter((call) => call.id !== callId))
    toast({
      title: "Call ended",
      description: `Call ${callId} has been terminated.`,
    })
    // optional: socketService.emit("call:end", { callId })
  }

  // === UI ===
  return (
    <div className="space-y-4">
      {/* Connection Status */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className={`w-2 h-2 rounded-full ${isConnected ? "bg-green-500" : "bg-red-500"}`} />
          <span className="text-sm font-medium">{isConnected ? "Connected" : "Connecting..."}</span>
        </div>
        <Badge variant="outline">{calls.length} Active</Badge>
      </div>

      <Separator />

      {/* Call List */}
      <ScrollArea className="h-96">
        {calls.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <Phone className="mx-auto h-8 w-8 mb-2 opacity-50" />
            <p className="text-sm">No active calls</p>
          </div>
        ) : (
          <div className="space-y-3">
            {calls.map((call) => (
              <div key={call.id} className="border rounded-lg p-3 space-y-3 bg-card">
                {/* Call Header */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className={`w-2 h-2 rounded-full ${getStatusColor(call.status)}`} />
                    <Badge variant="secondary" className="text-xs">
                      {getStatusText(call.status)}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-1 text-xs text-muted-foreground">
                    <Clock className="h-3 w-3" />
                    {formatDuration(call.duration)}
                  </div>
                </div>

                {/* Caller Info */}
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <User className="h-4 w-4 text-muted-foreground" />
                    <span className="font-medium text-sm">{call.callerName}</span>
                  </div>
                  <p className="text-xs text-muted-foreground ml-6">{call.callerId}</p>
                </div>

                {/* Call Actions */}
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={() => handleMuteCall(call.id)} className="flex-1">
                    <VolumeX className="h-3 w-3 mr-1" />
                    Mute
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => handleEndCall(call.id)}
                    className="flex-1"
                    style={{
                      backgroundColor: "#dc2626",
                      color: "#ffffff",
                      border: "none",
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.backgroundColor = "#b91c1c"
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.backgroundColor = "#dc2626"
                    }}
                  >
                    <PhoneOff className="h-3 w-3 mr-1" />
                    End
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </ScrollArea>
    </div>
  )
}

