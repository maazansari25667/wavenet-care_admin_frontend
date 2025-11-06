"use client"

import React, { useState, useEffect } from "react"
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select"
import axiosClient from "@/lib/axiosClient"

interface IVRTree {
  id: string
  name: string
}

interface IVRTreeSelectProps {
  value?: string
  onChange: (selectedId: string) => void
  placeholder?: string
}

export function IVRTreeSelect({
  value,
  onChange,
  placeholder = "Select an IVR Tree...",
}: IVRTreeSelectProps) {
  const [trees, setTrees] = useState<IVRTree[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    async function fetchIVRTrees() {
      try {
        setLoading(true)
        const response = await axiosClient.get<IVRTree[]>("/system-manager/ivr-trees")
        console.log(response.data)
        setTrees(response.data || [])
      } catch (err) {
        console.error(err)
        setError("Failed to load IVR trees")
      } finally {
        setLoading(false)
      }
    }
    fetchIVRTrees()
  }, [])

  if (loading) {
    return (
      <div className="flex items-center">
        <span>Loading IVR Trees...</span>
      </div>
    )
  }

  if (error) {
    return <div className="text-red-500 text-sm">{error}</div>
  }

  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className="w-full">
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {trees.map((tree) => (
          <SelectItem key={tree.id} value={tree.id}>
            {tree.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

