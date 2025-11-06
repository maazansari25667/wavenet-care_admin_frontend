"use client"

import { useState } from "react"
import type { ErrorLogFilters } from "@/types/error-log-types"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Search, Filter, X, Calendar, Download, RefreshCw } from "lucide-react"
import { cn } from "@/lib/utils"

interface ErrorLogFiltersProps {
  filters: ErrorLogFilters
  onFiltersChange: (filters: ErrorLogFilters) => void
  onExport: () => void
  onRefresh: () => void
  isLoading?: boolean
  className?: string
}

export function ErrorLogFiltersComponent({
  filters,
  onFiltersChange,
  onExport,
  onRefresh,
  isLoading = false,
  className,
}: ErrorLogFiltersProps) {
  const [isExpanded, setIsExpanded] = useState(false)

  const updateFilter = (key: keyof ErrorLogFilters, value: string | undefined) => {
    onFiltersChange({
      ...filters,
      [key]: value === "all" ? undefined : value,
    })
  }

  const clearFilters = () => {
    onFiltersChange({})
  }

  const getActiveFiltersCount = () => {
    return Object.values(filters).filter((value) => value !== undefined && value !== "" && value !== "all").length
  }

  const activeFiltersCount = getActiveFiltersCount()

  return (
    <Card className={cn("", className)}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CardTitle className="text-lg font-semibold">Error Logs</CardTitle>
            {activeFiltersCount > 0 && (
              <Badge variant="secondary" className="text-xs">
                {activeFiltersCount} filter{activeFiltersCount !== 1 ? "s" : ""} active
              </Badge>
            )}
          </div>

          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={onRefresh} disabled={isLoading} className="h-8 bg-transparent">
              <RefreshCw className={cn("h-3 w-3 mr-1", isLoading && "animate-spin")} />
              Refresh
            </Button>

            <Button variant="outline" size="sm" onClick={onExport} disabled={isLoading} className="h-8 bg-transparent">
              <Download className="h-3 w-3 mr-1" />
              Export
            </Button>

            <Button variant="outline" size="sm" onClick={() => setIsExpanded(!isExpanded)} className="h-8">
              <Filter className="h-3 w-3 mr-1" />
              Filters
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="pt-0">
        {/* Quick Search */}
        <div className="relative mb-4">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search error logs..."
            value={filters.searchTerm || ""}
            onChange={(e) => updateFilter("searchTerm", e.target.value)}
            className="pl-10"
          />
        </div>

        {/* Expanded Filters */}
        {isExpanded && (
          <div className="space-y-4 pt-4 border-t">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Source Filter */}
              <div className="space-y-2">
                <Label htmlFor="source-filter" className="text-sm font-medium">
                  Source
                </Label>
                <Select value={filters.source || "all"} onValueChange={(value) => updateFilter("source", value)}>
                  <SelectTrigger id="source-filter">
                    <SelectValue placeholder="All sources" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Sources</SelectItem>
                    <SelectItem value="nginx">Nginx</SelectItem>
                    <SelectItem value="asterisk">Asterisk</SelectItem>
                    <SelectItem value="pm2">PM2</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Level Filter */}
              <div className="space-y-2">
                <Label htmlFor="level-filter" className="text-sm font-medium">
                  Level
                </Label>
                <Select value={filters.level || "all"} onValueChange={(value) => updateFilter("level", value)}>
                  <SelectTrigger id="level-filter">
                    <SelectValue placeholder="All levels" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Levels</SelectItem>
                    <SelectItem value="critical">Critical</SelectItem>
                    <SelectItem value="error">Error</SelectItem>
                    <SelectItem value="warning">Warning</SelectItem>
                    <SelectItem value="info">Info</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Date From */}
              <div className="space-y-2">
                <Label htmlFor="date-from" className="text-sm font-medium">
                  From Date
                </Label>
                <div className="relative">
                  <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="date-from"
                    type="datetime-local"
                    value={filters.dateFrom || ""}
                    onChange={(e) => updateFilter("dateFrom", e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>

              {/* Date To */}
              <div className="space-y-2">
                <Label htmlFor="date-to" className="text-sm font-medium">
                  To Date
                </Label>
                <div className="relative">
                  <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="date-to"
                    type="datetime-local"
                    value={filters.dateTo || ""}
                    onChange={(e) => updateFilter("dateTo", e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>
            </div>

            {/* Clear Filters */}
            {activeFiltersCount > 0 && (
              <div className="flex justify-end pt-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={clearFilters}
                  className="h-8 text-muted-foreground hover:text-foreground"
                >
                  <X className="h-3 w-3 mr-1" />
                  Clear Filters
                </Button>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  )
}

