
"use client"

import React, { useEffect, useState } from "react"
import axiosClient from "@/lib/axiosClient"
import { cacheService } from "@/lib/cache-service"
import { SMSLog } from "../../types/sms-types"

type PaginationOptions = {
  route: string
  cacheKey: string
  initialPage?: number
  initialPageSize?: number
  cacheTTL?: number
  search?: string
  fields?: Record<string, any>
  include?: string[]
  autoFetch?: boolean // ← new! control fetching
}


interface DataTableProps<T> {
  data: T[]
  columns: {
    key: string
    header: string
    render: (item: T) => React.JSX.Element
  }[]
  loading?: boolean

  // 💖 Add these:
  currentPage?: number
  totalPages?: number
  pageSize?: number
  totalItems?: number
  onPageChange?: (page: number) => void
  onPageSizeChange?: (size: number) => void
  emptyMessage?: string
}

interface PaginationResult<T> {
  data: T[]
  total: number
  page: number
  setPage: (page: number) => void
  loading: boolean
  error: string | null
  totalPages: number
  hasNextPage: boolean
  hasPrevPage: boolean
  refresh: () => void
  setSearch: (search: string) => void
  setLimit: (limit: number) => void


  // These are the cute little aliases that were missing~!
  currentPage: number
  pageSize: number
  totalItems: number
  paginatedData: T[]
  setPaginatedData: (data: T[]) => void
  goToPage: (page: number) => void
  changePageSize: (size: number) => void
  setTotalItems: (total: number) => void
  setLoading: (loading: boolean) => void
}


export function usePagination<T = any>({
  route,
  cacheKey,
  initialPage = 1,
  initialPageSize = 10,
  search = "",
  fields = {},
  include = [],
  cacheTTL = 5 * 60 * 1000,
  autoFetch = true
}: PaginationOptions): PaginationResult<T> {
  const [data, setData] = useState<T[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(initialPage)
  const [pageLimit, setPageLimit] = useState(initialPageSize)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [searchTerm, setSearchTerm] = useState(search)

  const generateCacheKey = () =>
    `${cacheKey}_${page}_${pageLimit}_${searchTerm}_${JSON.stringify(fields)}_${include.join(",")}`

  const fetchData = async (useCache = true) => {
    setLoading(true)
    setError(null)

    try {
      const key = generateCacheKey()

      if (useCache) {
        const cached = cacheService.get<{ data: T[]; total: number }>(key)
        if (cached) {
          setData(cached.data)
          setTotal(cached.total)
          setLoading(false)
          return
        }
      }

      const res = await axiosClient.get(route, {
        params: {
          page,
          limit: pageLimit,
          searchKeyword: searchTerm,
          skip: (page - 1) * pageLimit
        },
      })

      const responseData = {
        data: res.data.data || res.data,
        count: res.data.meta.count || 0,
      }

      cacheService.set(key, responseData, cacheTTL)
      setData(responseData.data)
      setTotal(responseData.count)
    } catch (err: any) {
      setError(err.response?.data?.message || err.message || "Failed to fetch data")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (autoFetch) {
      fetchData()
    }
  }, [page, pageLimit, searchTerm, JSON.stringify(fields), include.join(","), cacheKey])

  const totalPages = Math.ceil(total / pageLimit)

  return {
    data,
    total,
    page,
    setPage,
    loading,
    error,
    totalPages,
    hasNextPage: page < totalPages,
    hasPrevPage: page > 1,
    refresh: () => {
      cacheService.invalidatePattern(cacheKey)
      setLoading(true)
      fetchData(false)
    },
    setLoading: setLoading,
    setSearch: (term: string) => {
      setSearchTerm(term)
      setPage(1)
    },
    setLimit: (limit: number) => {
      setPageLimit(limit)
      setPage(1)
    },

    // Aliases
    currentPage: page,
    pageSize: pageLimit,
    totalItems: total,
    paginatedData: data,
    setPaginatedData: setData,
    goToPage: setPage,
    changePageSize: (size: number) => {
      setPageLimit(size)
      setPage(1)
    },
    setTotalItems: setTotal
  }
}

