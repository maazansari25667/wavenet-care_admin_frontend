"use client"

import { useEffect, useState } from "react"
import axiosClient from "@/lib/axiosClient"
import { authService } from "@/lib/auth-service"

export function ApiTest() {
  const [results, setResults] = useState<any>({})
  const [loading, setLoading] = useState(false)

  const testEndpoints = async () => {
    setLoading(true)
    const endpoints = [
      { name: "agent-status", url: "/agent-status" },
      { name: "agents", url: "/agents" },
      { name: "call-stats", url: "/call-stats" },
      { name: "summary", url: "/summary" }
    ]

    const newResults: any = {}
    
    for (const endpoint of endpoints) {
      try {
        console.log(`Testing ${endpoint.name}...`)
        const response = await axiosClient.get(endpoint.url)
        newResults[endpoint.name] = {
          success: true,
          data: response.data,
          status: response.status
        }
        console.log(`✅ ${endpoint.name}:`, response.data)
      } catch (error: any) {
        newResults[endpoint.name] = {
          success: false,
          error: error.response?.data || error.message,
          status: error.response?.status
        }
        console.error(`❌ ${endpoint.name}:`, error.response?.data || error.message)
      }
    }
    
    setResults(newResults)
    setLoading(false)
  }

  useEffect(() => {
    // Test on mount
    testEndpoints()
  }, [])

  return (
    <div className="p-4 border rounded-lg">
      <div className="mb-4">
        <h3 className="text-lg font-semibold">API Endpoints Test</h3>
        <p className="text-sm text-gray-600">
          Token: {authService.getToken() ? "✅ Present" : "❌ Missing"}
        </p>
        <p className="text-sm text-gray-600">
          User: {authService.getUser()?.name || "❌ Missing"}
        </p>
      </div>
      
      <button 
        onClick={testEndpoints}
        disabled={loading}
        className="mb-4 px-4 py-2 bg-blue-500 text-white rounded disabled:opacity-50"
      >
        {loading ? "Testing..." : "Test All Endpoints"}
      </button>

      <div className="space-y-2">
        {Object.entries(results).map(([name, result]: [string, any]) => (
          <div key={name} className="p-2 border rounded">
            <div className="flex items-center gap-2">
              <span className={result.success ? "text-green-600" : "text-red-600"}>
                {result.success ? "✅" : "❌"}
              </span>
              <strong>{name}</strong>
              <span className="text-sm text-gray-500">({result.status})</span>
            </div>
            <div className="mt-1 text-sm">
              {result.success ? (
                <pre className="bg-gray-100 p-2 rounded text-xs overflow-auto">
                  {JSON.stringify(result.data, null, 2)}
                </pre>
              ) : (
                <pre className="bg-red-100 p-2 rounded text-xs text-red-800">
                  {JSON.stringify(result.error, null, 2)}
                </pre>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}