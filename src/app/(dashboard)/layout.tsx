"use client"
import type React from "react"
import { useEffect, useState } from "react"
import { WebPhoneProvider } from "@/context/WebPhoneContext"
import { Provider } from "react-redux"
import { store } from "../store"
import { useAuth } from "@/components/providers/auth-provider"

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const [isMounted, setIsMounted] = useState(false)
  const { isAuthenticated } = useAuth()

  useEffect(() => {
    setIsMounted(true)
  }, [])

  if (!isMounted) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    )
  }

  // Dashboard content is protected - this will be redirected by auth provider if not authenticated
  return (
    <Provider store={store}>
      <WebPhoneProvider>
        {children}
      </WebPhoneProvider>
    </Provider>
  )
}
