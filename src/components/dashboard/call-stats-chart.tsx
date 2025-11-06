
"use client"

import axiosClient from "@/lib/axiosClient"
import { useEffect, useState } from "react"
import { Bar, BarChart, ResponsiveContainer, XAxis, YAxis, Tooltip, Legend } from "recharts"
import { useAuth } from "@/components/providers/auth-provider"

interface CallStats {
  name: string
  inbound: number
  outbound: number
}

export function CallStatsChart() {
  const [data, setData] = useState<CallStats[]>([])
  const [mounted, setMounted] = useState(false)
  const { isAuthenticated } = useAuth()

  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    if (!mounted || !isAuthenticated) return
    
    const fetchStats = async () => {
      try {
        const { data } = await axiosClient.get<CallStats[]>("/call-stats")
        setData(data)
      } catch (error) {
        console.error("Failed to fetch call stats:", error)
      }
    }

    fetchStats()
  }, [mounted, isAuthenticated])

  if (!mounted) {
    return null
  }

  if (!isAuthenticated) {
    return (
      <div className="flex items-center justify-center h-[350px]">
        <p className="text-muted-foreground text-sm">Authentication required</p>
      </div>
    )
  }

  return (
    <ResponsiveContainer width="100%" height={350}>
      <BarChart data={data}>
        <XAxis dataKey="name" stroke="#888888" fontSize={12} tickLine={false} axisLine={false} />
        <YAxis stroke="#888888" fontSize={12} tickLine={false} axisLine={false} />
        <Tooltip />
        <Legend />
        <Bar dataKey="inbound" name="Inbound Calls" fill="#22c55e" radius={[4, 4, 0, 0]} />
        <Bar dataKey="outbound" name="Outbound Calls" fill="#3b82f6" radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  )
}

