
"use client"

import { useEffect, useState } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import {
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts"

type MetricData = {
  time: string
  value: number
}

export function ServerMetrics() {
  const [disk, setDisk] = useState(0)
  const [network, setNetwork] = useState(0)

  const [cpuData, setCpuData] = useState<MetricData[]>([])
  const [memoryData, setMemoryData] = useState<MetricData[]>([])


  useEffect(() => {
    const eventSource = new EventSource(`${process.env.NEXT_PUBLIC_BACKEND_URL}/system-manager/usage?token=${localStorage.getItem("token")}`)

    eventSource.onmessage = (event) => {
      const parsed = JSON.parse(event.data)
      const { cpu, memory, disk, network, timestamp } = parsed

      const time = new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })

      if (typeof cpu === 'number') {
        setCpuData(prev => [...prev.slice(-11), { time, value: cpu }])
      }

      if (typeof memory === 'number') {
        setMemoryData(prev => [...prev.slice(-11), { time, value: memory }])
      }

      if (typeof disk === 'number') {
        setDisk(parsed.disk)
      }

      if (typeof network === 'number') {
        setNetwork(parsed.network)
      }
    }

    eventSource.onerror = (error) => {
      console.error("Mila-chan SSE error 😿:", error)
      eventSource.close()
    }

    return () => {
      eventSource.close()
    }
  }, [])

  console.log(network)

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardContent className="pt-6">
            <div className="text-sm font-medium mb-2">CPU Usage</div>

            <div className="flex items-center justify-between mb-2">
              <div className="text-2xl font-bold">
                {cpuData.length > 0 ? cpuData[cpuData.length - 1].value : 0}%
              </div>
              <div className="text-xs text-muted-foreground">Live</div>
            </div>
            <ResponsiveContainer width="100%" height={150}>
              <LineChart data={cpuData}>
                <XAxis dataKey="time" stroke="#888888" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="#888888" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(value) => `${value}%`} />
                <Tooltip />
                <Line type="monotone" dataKey="value" stroke="#adfa1d" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="text-sm font-medium mb-2">Memory Usage</div>
            <div className="flex items-center justify-between mb-2">
              <div className="text-2xl font-bold">{memoryData.length > 0 ? memoryData[memoryData.length - 1].value : 0}%</div>
              <div className="text-xs text-muted-foreground">Live</div>
            </div>
            <ResponsiveContainer width="100%" height={150}>
              <LineChart data={memoryData}>
                <XAxis dataKey="time" stroke="#888888" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="#888888" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(value) => `${value}%`} />
                <Tooltip />
                <Line type="monotone" dataKey="value" stroke="#0ea5e9" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardContent className="pt-6">
            <div className="text-sm font-medium">Disk Usage</div>
            <div className="flex items-center justify-between mt-2">
              <div className="text-2xl font-bold">{disk}%</div>
              <div className="text-xs text-muted-foreground">Approx. usage</div>
            </div>
            <Progress value={disk} className="mt-2" />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-sm font-medium">Network Usage</div>
            <div className="flex items-center justify-between mt-2">
              <div className="text-2xl font-bold">{network}Mb/s</div>
              <div className="text-xs text-muted-foreground">Live throughput</div>
            </div>
            <Progress value={network} className="mt-2" />
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

