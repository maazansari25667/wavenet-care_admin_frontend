
"use client"

import { useState, useMemo, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Search, RefreshCw, Users, Phone, Wifi, WifiOff } from "lucide-react"
import { AgentProfileCard } from "./agent-profile-card"
import { useAgentStatus } from "@/hooks/useAgentSocket"
import { useWebPhone } from "@/context/WebPhoneContext"
import axiosClient from "@/lib/axiosClient"
import { AgentStatus } from "../../types/agent-status-type"

export function RealtimeAgentStatus() {
  const { agents: socketAgents, loading: socketLoading, isConnected } = useAgentStatus()
  const [apiAgents, setApiAgents] = useState<AgentStatus[]>([])
  const [apiLoading, setApiLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [statusFilter, setStatusFilter] = useState<string>("all")
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  // Fetch agents from API as fallback
  useEffect(() => {
    if (!mounted) return
    
    const fetchAgents = async () => {
      try {
        setApiLoading(true)
        const { data } = await axiosClient.get("/agents")
        
        // Transform backend agent data to frontend format
        const transformedAgents: AgentStatus[] = data.map((agent: any) => ({
          id: agent.id,
          name: agent.name,
          email: agent.sipUname + "@example.com", // Create email from sipUname
          profileImage: agent.profilePicture,
          status: agent.status.toLowerCase(), // Convert "AVAILABLE" to "available"
          extension: agent.phoneNumber,
          department: "General",
          lastActivity: new Date(agent.updatedAt),
          totalCallsToday: 0,
          avgCallDuration: 0,
        }))
        
        setApiAgents(transformedAgents)
        console.log("✨ Fetched agents from API:", transformedAgents)
      } catch (error) {
        console.error("Failed to fetch agents:", error)
      } finally {
        setApiLoading(false)
      }
    }

    fetchAgents()
    
    // Refresh every 30 seconds
    const interval = setInterval(fetchAgents, 30000)
    return () => clearInterval(interval)
  }, [mounted])

  // Use socket data if available, otherwise use API data
  const agents = socketAgents.length > 0 ? socketAgents : apiAgents
  const loading = socketLoading || (socketAgents.length === 0 && apiLoading)

  // Filter agents based on search and status
  const filteredAgents = useMemo(() => {
    return agents.filter((agent) => {
      const matchesSearch =
        agent.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        agent.department?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        agent.extension?.includes(searchTerm)

      const matchesStatus = statusFilter === "all" || agent.status === statusFilter

      return matchesSearch && matchesStatus
    })
  }, [agents, searchTerm, statusFilter])

  // Calculate statistics
  const stats = useMemo(() => {
    const total = agents.length
    const available = agents.filter((a) => a.status === "available").length
    const inCall = agents.filter((a) => a.status === "communicating").length
    const offline = agents.filter((a) => a.status === "offline").length

    return { total, available, inCall, offline }
  }, [agents]);

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })
  }

  if (!mounted) {
    return null
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-center h-64">
          <div className="flex items-center space-x-2">
            <RefreshCw className="w-6 h-6 animate-spin" />
            <span>Loading agent status...</span>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Connection Status Alert */}
      {!isConnected && (
        <Alert className="border-yellow-200 bg-yellow-50">
          <WifiOff className="h-4 w-4" />
          <AlertDescription>
            Real-time connection unavailable. Displaying data from API (refreshes every 30s).
          </AlertDescription>
        </Alert>
      )}

      {/* Statistics Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Agents</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.total}</div>
            <div className="flex items-center space-x-2 mt-2">
              {isConnected ? (
                <div className="flex items-center space-x-1 text-green-600">
                  <Wifi className="w-3 h-3" />
                  <span className="text-xs">Live</span>
                </div>
              ) : (
                <div className="flex items-center space-x-1 text-yellow-600">
                  <WifiOff className="w-3 h-3" />
                  <span className="text-xs">API</span>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Available</CardTitle>
            <div className="w-3 h-3 rounded-full bg-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{stats.available}</div>
            <p className="text-xs text-muted-foreground">Ready to take calls</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">In Call</CardTitle>
            <Phone className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">{stats.inCall}</div>
            <p className="text-xs text-muted-foreground">Currently active</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Offline</CardTitle>
            <div className="w-3 h-3 rounded-full bg-gray-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-gray-600">{stats.offline}</div>
            <p className="text-xs text-muted-foreground">Not available</p>
          </CardContent>
        </Card>
      </div>

      {/* Filters and Search */}
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
        <div className="flex flex-col sm:flex-row gap-4 flex-1">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
            <Input
              placeholder="Search agents..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>

          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Filter by status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="available">Available</SelectItem>
              <SelectItem value="communicating">In Call</SelectItem>
              <SelectItem value="ringing">Ringing</SelectItem>
              <SelectItem value="busy">Busy</SelectItem>
              <SelectItem value="offline">Offline</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-center space-x-2">
          <Badge variant="outline" className="text-xs">
            Last updated: {formatTime(new Date())}
          </Badge>
          <Button
            variant="outline"
            size="sm"
            onClick={() => window.location.reload()}
            className="flex items-center space-x-2"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Refresh</span>
          </Button>
        </div>
      </div>

      {/* Agent Cards Grid */}
      {filteredAgents.length === 0 ? (
        <Card>
          <CardContent className="flex items-center justify-center h-64">
            <div className="text-center space-y-2">
              <Users className="w-12 h-12 text-muted-foreground mx-auto" />
              <h3 className="text-lg font-semibold">No agents found</h3>
              <p className="text-muted-foreground">
                {searchTerm || statusFilter !== "all"
                  ? "Try adjusting your search or filter criteria"
                  : "No agents are currently available"}
              </p>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filteredAgents.map((agent) => (
            <AgentProfileCard key={agent.id} agent={agent} />
          ))}
        </div>
      )}

      {/* Results Summary */}
      {filteredAgents.length > 0 && (
        <div className="text-center text-sm text-muted-foreground">
          Showing {filteredAgents.length} of {agents.length} agents
          {(searchTerm || statusFilter !== "all") && (
            <Button
              variant="link"
              size="sm"
              onClick={() => {
                setSearchTerm("")
                setStatusFilter("all")
              }}
              className="ml-2 h-auto p-0 text-xs"
            >
              Clear filters
            </Button>
          )}
        </div>
      )}
    </div>
  )
}

