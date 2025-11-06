
"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  BarChart3,
  Users,
  Building2,
  Phone,
  Settings,
  CreditCard,
  AlertTriangle,
  Activity,
  Palette,
  LogOut,
  PhoneCall,
  History,
  PersonStanding,
  MessageSquareDot,
  Network,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Calendar,
  Handshake,
  SmilePlus,
  HeartHandshake,
  MoreVertical,
  Ellipsis,
  Shield
} from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { useAuth } from "@/components/providers/auth-provider"

const routes = [
  { label: "Dashboard", icon: BarChart3, href: "/dashboard", requireAdmin: true },
  { label: "Agents", icon: Users, href: "/agents", requireAdmin: true },
  { label: "Call Logs", icon: History, href: "/call-logs" },
  { label: "Companies", icon: Building2, href: "/companies", requireAdmin: true },
  { label: "SIP Settings", icon: Phone, href: "/sip-settings", requireAdmin: true },
  { label: "Subscriptions", icon: CreditCard, href: "/subscriptions", requireAdmin: true },
  { label: "SMS", icon: MessageSquareDot, href: "/sms", requireAdmin: false },
  { label: "IVR Management", icon: PhoneCall, href: "/ivr-management", requireAdmin: true },
  { label: "Error Reports", icon: AlertTriangle, href: "/error-reports", requireAdmin: true },
  { label: "System Status", icon: Activity, href: "/system-status", requireAdmin: true },
  { label: "Manage Users", icon: PersonStanding, href: "/user-management", requireAdmin: true },
  { label: "Themes", icon: Palette, href: "/themes" },
  {
    label: "CRM",
    icon: Network,
    href: "/crm",
    children: [
      { label: "Auto Dialer", icon: PhoneCall, href: "/crm/autodialer", },
      { label: "Leads", icon: Handshake, href: "/crm/leads", },
      { label: "Appointments", icon: Calendar, href: "/crm/appointments", },
      { label: "Employee", icon: PersonStanding, href: "/crm/company-members", },
      { label: "CRM Status", icon: SmilePlus, href: "/crm/crm-status", },
      { label: "Services", icon: HeartHandshake, href: "/crm/crm-services", },
    ]
  },
  {
    label: "More",
    icon: Ellipsis,
    href: "/settings",
    children: [
      { label: "Settings", icon: Settings, href: "/settings" },
      { label: "Settings Manager", icon: Shield, href: "/settings/settings-manager", requireAdmin: true },
    ]
  },
]

export function Sidebar() {
  const pathname = usePathname()
  const { user, logout, hasRole } = useAuth()
  const [collapsed, setCollapsed] = useState(false)
  const [showLabels, setShowLabels] = useState(true)
  const [animateLabels, setAnimateLabels] = useState(false)
  const [openMenus, setOpenMenus] = useState<{ [key: string]: boolean }>({})

  // Handle animation timing for showing labels
  useEffect(() => {
    if (collapsed) {
      setShowLabels(false)
      setAnimateLabels(false)
      setOpenMenus({}) // auto-close menus when collapsed
    } else {
      const timer = setTimeout(() => {
        setShowLabels(true)
        setTimeout(() => setAnimateLabels(true), 20)
      }, 300)
      return () => clearTimeout(timer)
    }
  }, [collapsed])


  const filteredRoutes = routes
    .filter((route) => {
      if (route.requireAdmin && !hasRole("admin")) return false
      const isSubscriptionActive = new Date(user?.subscription?.expiresAt || "") > new Date()
      if (
        !hasRole("admin") &&
        (route.label === "SMS" &&
          (!user?.subscription?.isSMSSubscribed || !isSubscriptionActive))
      ) return false
      return true
    })
    .map((route) => ({
      ...route,
      children: route.children?.filter((child) => {
        if (child.requireAdmin && !hasRole("admin")) return false
        return true
      }),
    }))


  const toggleMenu = (label: string) => {
    setOpenMenus((prev) => ({
      ...prev,
      [label]: !prev[label],
    }))
  }

  return (
    <div
      className={cn(
        "flex flex-col h-full border-r bg-card transition-all duration-300",
        collapsed ? "w-16" : "w-64"
      )}
    >
      {/* Header */}
      <div className="p-4 flex items-center justify-between">
        {showLabels && (
          <div
            className={cn(
              "transition-all duration-300",
              animateLabels ? "opacity-100 translate-x-0" : "opacity-0 -translate-x-2"
            )}
          >
            <h1 className="text-xl font-bold">Wavenet</h1>
            <p className="text-sm text-muted-foreground">Admin Dashboard</p>
            {user && <div className="mt-1 text-xs text-muted-foreground">Welcome, {user.email}</div>}
          </div>
        )}
        <Button
          variant="ghost"
          className="cursor-pointer"
          size="icon"
          onClick={() => setCollapsed(!collapsed)}
        >
          {collapsed ? <ChevronRight /> : <ChevronLeft />}
        </Button>
      </div>

      {/* Links */}
      <div className="flex-1 px-2 py-2 space-y-1 overflow-y-auto transition-all duration-300">
        {filteredRoutes.map((route) => (
          <div key={route.href}>
            <Link
              href={route.href}
              onClick={(e) => {
                if (route.children) {
                  e.preventDefault()
                  toggleMenu(route.label)
                }
              }}
              className={cn(
                "flex items-center rounded-lg px-3 py-2 text-sm transition-all hover:bg-accent",
                pathname === route.href
                  ? "bg-accent text-accent-foreground"
                  : "text-muted-foreground"
              )}
            >
              <route.icon className="h-5 w-5 flex-shrink-0" />
              {showLabels && (
                <span
                  className={cn(
                    "ml-3 flex-1 transition-all duration-300",
                    animateLabels ? "opacity-100 translate-x-0" : "opacity-0 -translate-x-2"
                  )}
                >
                  {route.label}
                </span>
              )}
              {showLabels && route.children && (
                <span className="ml-auto">
                  {openMenus[route.label] ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                </span>
              )}
            </Link>

            {/* Submenu */}
            {route.children && openMenus[route.label] && (
              <div className="ml-8 mt-1 space-y-1 transition-all">
                {route.children.map((child) => (
                  <Link
                    key={child.href}
                    href={child.href}
                    className={cn(
                      "flex items-center rounded-lg px-3 py-2 text-sm transition-all hover:bg-accent",
                      pathname === child.href
                        ? "bg-accent text-accent-foreground"
                        : "text-muted-foreground"
                    )}
                  >
                    <child.icon className="h-4 w-4 flex-shrink-0" />
                    {showLabels && (
                      <span
                        className={cn(
                          "ml-3 transition-all duration-300",
                          animateLabels ? "opacity-100 translate-x-0" : "opacity-0 -translate-x-2"
                        )}
                      >
                        {child.label}
                      </span>
                    )}
                  </Link>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Footer */}
      <div className="p-4 border-t">
        <Button
          variant="outline"
          className="w-full justify-start cursor-pointer"
          size="sm"
          onClick={logout}
        >
          <LogOut className="h-4 w-4 mr-2 flex-shrink-0" />
          {showLabels && (
            <span
              className={cn(
                "transition-all duration-300",
                animateLabels ? "opacity-100 translate-x-0" : "opacity-0 -translate-x-2"
              )}
            >
              Logout
            </span>
          )}
        </Button>
      </div>
    </div>
  )
}

