// hooks/useServerMetrics.ts
import { useEffect, useState } from "react"

type Metrics = {
  cpu: number
  memory: number
  disk: number
  network: number
  timestamp: string
}

export function useServerMetrics() {
  const [metrics, setMetrics] = useState<Metrics | null>(null)

  useEffect(() => {
    const eventSource = new EventSource(`${process.env.NEXT_PUBLIC_BACKEND_URL}/system-manager/usage?token=${localStorage.getItem("token")}`)

    eventSource.onmessage = (event) => {
      console.log(event)
      const parsed = JSON.parse(event.data)
      setMetrics(parsed)
    }

    eventSource.onerror = (error) => {
      console.error("Mila-chan SSE error 😿:", error)
      eventSource.close()
    }

    return () => {
      eventSource.close()
    }
  }, [])

  return metrics
}

