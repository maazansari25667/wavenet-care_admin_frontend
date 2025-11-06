"use client"

import { useState, useEffect } from "react"
import { format } from "date-fns"
import { Filter, Send, Calendar, Phone, User, MessageSquare } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { DataTable } from "@/components/ui/data-table"
import { usePagination } from "@/lib/usePagination"
import type { SMSLog, SMSFilters } from "../../../types/sms-types"
import { SMSSendModal } from "./sms-send-modal"
import axiosClient from "@/lib/axiosClient"
import { useToast } from "@/hooks/use-toast"

export function SMSLogsTable() {
  const [smsLogs, setSmsLogs] = useState<SMSLog[]>([])
  const [showSendModal, setShowSendModal] = useState(false)
  const [filters, setFilters] = useState<SMSFilters>({})
  const [searchTerm, setSearchTerm] = useState("")
  const { toast } = useToast()

  const {
    currentPage,
    pageSize,
    totalItems,
    totalPages,
    goToPage,
    loading,
    setLoading,
    changePageSize,
    paginatedData,
    setPaginatedData,
    setTotalItems,
    refresh,
  } = usePagination<SMSLog>({
    initialPageSize: 10,
    cacheKey: "sms",
    route: "sms",
    autoFetch: false
  })
  const fetchSMSLogs = async () => {
    try {
      setLoading(true)
      const params = new URLSearchParams({
        page: String(currentPage ?? 1),
        limit: String(pageSize ?? 10),
        searchKeyword: searchTerm || '',
        ...Object.fromEntries(
          Object.entries(filters || {}).filter(
            ([_, v]) => v !== undefined && v !== null && typeof v !== 'object'
          )
        )
      });


      const response = await axiosClient.get(`/sms?${params}`)
      const { data, meta } = response.data

      setSmsLogs(data || [])
      setTotalItems(meta.count || 0)
      setPaginatedData(data || [])
    } catch (error) {
      console.error("Error fetching SMS logs:", error)
      toast({
        title: "Error",
        description: "Failed to fetch SMS logs",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchSMSLogs()
  }, [currentPage, pageSize, filters, searchTerm])

  const getStatusBadge = (status: string) => {
    const variants = {
      sent: "default",
      success: "success",
      delivered: "success",
      failed: "destructive",
      pending: "secondary",
    } as const

    return (
      <Badge variant={"default"} >
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </Badge>
    )
  }

  const getDirectionBadge = (direction: string) => {
    return (
      <Badge variant={direction === "inbound" ? "outline" : "default"
      }>
        {direction === "inbound" ? "↓ In" : "↑ Out"}
      </Badge>
    )
  }

  const columns = [
    {
      key: "numbers",
      header: "Phone Number",
      render: (log: SMSLog) => (
        <div className="flex items-center gap-2" >
          <Phone className="h-4 w-4 text-muted-foreground" />
          < span className="font-mono" > {log.numbers} </span>
        </div>
      ),
    },
    {
      key: "service",
      header: "Service",
      cell: (log: SMSLog) => {
        return (
          <div className="flex items-center gap-2">
            <span className="text-sm">
              {log.service ?? "Unknown"}
            </span>
          </div>
        );
      }
    },
    {
      key: "direction",
      header: "Direction",
      render: (log: SMSLog) => (
        <span>{log.direction}</span>
      )
    },
    {
      key: "route",
      header: "Route",
      cell: (log: SMSLog) => {
        return (
          <div>
            <span>{log.route === 0 ? "No Route" : log.route}</span>
          </div>
        )
      }
    },
    {
      key: "content",
      header: "Message",
      render: (log: SMSLog) => {
        return (
          <div className="max-w-xs" >
            <p className="truncate text-sm" title={log.content} >
              {log.content}
            </p>
          </div>
        )
      },
    },
    {
      key: "sender",
      header: "Sender ID",
      render: (log: SMSLog) => (
        <div className="flex items-center gap-2" >
          <User className="h-4 w-4 text-muted-foreground" />
          <span>{log.senderId} </span>
        </div>
      ),
    },

    {
      key: "status",
      header: "Status",
      render: (log: SMSLog) => getStatusBadge(log.status || "failed"),
    },


    {
      accessorKey: "charged",
      header: "Charged",
      cell: (log: SMSLog) => {
        return (
          <div className="flex items-center gap-2">
            <span className="text-sm">
              {typeof log.charged === 'number' ? log.charged.toFixed(2) : '—'}
            </span>
          </div>
        );
      }
    },
    {
      key: "createdAt",
      header: "Date",
      render: (log: SMSLog) => (
        <div className="flex items-center gap-2" >
          <Calendar className="h-4 w-4 text-muted-foreground" />
          <span className="text-sm" > {format(new Date(log.createdAt).toLocaleString(), "MMM dd, yyyy HH:mm")
          } </span>
        </div>
      ),
    },

  ]

  const handleFilterChange = (key: keyof SMSFilters, value: string) => {
    setFilters((prev) => ({
      ...prev,
      [key]: value || undefined,
    }))
  }

  const clearFilters = () => {
    setFilters({})
    setSearchTerm("")
  }

  return (
    <div className="space-y-6" >
      {/* Header */}
      < div className="flex items-center justify-between" >
        <div>
          <h1 className="text-3xl font-bold" > SMS Logs </h1>
          < p className="text-muted-foreground" > View and manage SMS message logs </p>
        </div>
        < Button onClick={() => setShowSendModal(true)} className="gap-2" >
          <Send className="h-4 w-4" />
          Send SMS
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-4" >
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2" >
            <CardTitle className="text-sm font-medium" > Total Messages </CardTitle>
            < MessageSquare className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          < CardContent >
            <div className="text-2xl font-bold" > {totalItems} </div>
          </CardContent>
        </Card>
        < Card >
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2" >
            <CardTitle className="text-sm font-medium" > Delivered </CardTitle>
            < Badge variant="default" className="h-4 w-4 p-0" />
          </CardHeader>
          < CardContent >
            <div className="text-2xl font-bold" > {smsLogs.filter((log) => log.status === "delivered").length} </div>
          </CardContent>
        </Card>
        < Card >
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2" >
            <CardTitle className="text-sm font-medium" > Failed </CardTitle>
            < Badge variant="destructive" className="h-4 w-4 p-0" />
          </CardHeader>
          < CardContent >
            <div className="text-2xl font-bold" > {smsLogs.filter((log) => log.status === "failed").length} </div>
          </CardContent>
        </Card>
        < Card >
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2" >
            <CardTitle className="text-sm font-medium" > Pending </CardTitle>
            < Badge variant="secondary" className="h-4 w-4 p-0" />
          </CardHeader>
          < CardContent >
            <div className="text-2xl font-bold" > {smsLogs.filter((log) => log.status === "pending").length} </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2" >
            <Filter className="h-4 w-4" />
            Filters
          </CardTitle>
        </CardHeader>
        < CardContent >
          <div className="grid gap-4 md:grid-cols-6" >
            <div className="md:col-span-2" >
              <Input
                placeholder="Search messages..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full"
              />
            </div>
            < Select value={filters.status || ""} onValueChange={(value) => handleFilterChange("status", value)}>
              <SelectTrigger>
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              < SelectContent >
                <SelectItem value="all" > All Statuses </SelectItem>
                < SelectItem value="sent" > Sent </SelectItem>
                < SelectItem value="delivered" > Delivered </SelectItem>
                < SelectItem value="failed" > Failed </SelectItem>
                < SelectItem value="pending" > Pending </SelectItem>
              </SelectContent>
            </Select>
            < Select value={filters.direction || ""} onValueChange={(value) => handleFilterChange("direction", value)}>
              <SelectTrigger>
                <SelectValue placeholder="Direction" />
              </SelectTrigger>
              < SelectContent >
                <SelectItem value="all" > All Directions </SelectItem>
                < SelectItem value="inbound" > Inbound </SelectItem>
                < SelectItem value="outbound" > Outbound </SelectItem>
              </SelectContent>
            </Select>
            < Input
              type="date"
              placeholder="From Date"
              value={filters.dateFrom || ""}
              onChange={(e) => handleFilterChange("dateFrom", e.target.value)}
            />
            < Input
              type="date"
              placeholder="To Date"
              value={filters.dateTo || ""}
              onChange={(e) => handleFilterChange("dateTo", e.target.value)}
            />
          </div>
          < div className="flex justify-end mt-4" >
            <Button variant="outline" onClick={clearFilters} >
              Clear Filters
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* SMS Logs Table */}
      <Card>
        <CardContent className="p-5" >
          <DataTable
            onRefresh={refresh}
            page={currentPage}
            total={totalItems}
            data={Array.isArray(paginatedData) ? paginatedData : []}
            columns={columns as [] || []}
            loading={loading}
            totalPages={totalPages}
            onPageChange={goToPage}
            onLimitChange={changePageSize}
          />
        </CardContent>
      </Card>

      {/* Send SMS Modal */}
      <SMSSendModal open={showSendModal} onOpenChange={setShowSendModal} onSuccess={fetchSMSLogs} />
    </div>
  )
}

