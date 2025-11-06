"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { useAuth } from "@/components/providers/auth-provider";
import { useState } from "react";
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
  History,
  PersonStanding,
  MessageSquareDot,
  Network,
  Calendar,
  Handshake,
  PhoneCall,
  SmilePlus,
  HeartHandshake,
  Shield,
  Ellipsis,
  ChevronDown,
  ChevronUp,
} from "lucide-react";

const nav = [
  {
    label: "Operations",
    items: [
      { href: "/dashboard", label: "Dashboard", icon: BarChart3, requireAdmin: true },
      { href: "/agents", label: "Agents", icon: Users, requireAdmin: true },
      { href: "/call-logs", label: "Call Logs", icon: History },
      { href: "/companies", label: "Companies", icon: Building2, requireAdmin: true },
      { href: "/sip-settings", label: "SIP Settings", icon: Phone, requireAdmin: true },
      { href: "/subscriptions", label: "Subscriptions", icon: CreditCard, requireAdmin: true },
      { href: "/sms", label: "SMS", icon: MessageSquareDot, requireSMSSubscription: true },
      { href: "/ivr-management", label: "IVR Management", icon: PhoneCall, requireAdmin: true },
      { href: "/error-reports", label: "Error Reports", icon: AlertTriangle, requireAdmin: true },
      { href: "/system-status", label: "System Status", icon: Activity, requireAdmin: true },
      { href: "/user-management", label: "Manage Users", icon: PersonStanding, requireAdmin: true },
      { href: "/themes", label: "Themes", icon: Palette },
      {
        href: "/crm",
        label: "CRM",
        icon: Network,
        hasChildren: true,
        children: [
          { href: "/crm/autodialer", label: "Auto Dialer", icon: PhoneCall },
          { href: "/crm/leads", label: "Leads", icon: Handshake },
          { href: "/crm/appointments", label: "Appointments", icon: Calendar },
          { href: "/crm/company-members", label: "Employee", icon: PersonStanding },
          { href: "/crm/crm-status", label: "CRM Status", icon: SmilePlus },
          { href: "/crm/crm-services", label: "Services", icon: HeartHandshake },
        ],
      },
      {
        href: "/more",
        label: "More",
        icon: Ellipsis,
        hasChildren: true,
        children: [
          { href: "/settings", label: "Settings", icon: Settings },
          { href: "/settings/settings-manager", label: "Settings Manager", icon: Shield, requireAdmin: true },
        ],
      },
    ],
  },
];

export function Sidebar({
  collapsed,
  onToggle,
}: {
  collapsed?: boolean;
  onToggle?: () => void;
}) {
  const pathname = usePathname();
  const { user, hasRole } = useAuth();
  const [openMenus, setOpenMenus] = useState<{ [key: string]: boolean }>({
    "CRM": true, // Open CRM menu by default
    "More": true, // Open More menu by default
  });

  const toggleMenu = (label: string) => {
    setOpenMenus((prev) => ({
      ...prev,
      [label]: !prev[label],
    }));
  };

  const filterNavItems = (items: any[]) => {
    return items.filter((item) => {
      // For now, show all admin features since we're dealing with agents, not separate user roles
      // if (item.requireAdmin && !hasRole("admin")) return false;
      
      if (item.requireSMSSubscription) {
        const isSubscriptionActive = new Date(user?.subscription?.expiresAt || "") > new Date();
        if (!hasRole("admin") && 
            (!user?.subscription?.isSMSSubscribed || !isSubscriptionActive)) {
          return false;
        }
      }
      
      return true;
    });
  };

  return (
    <aside
      className={cn(
        "h-dvh sticky top-0 border-r bg-card/50 backdrop-blur-xl text-card-foreground premium-sidebar",
        collapsed ? "w-16" : "w-64"
      )}
    >
      <div className="px-4 py-3 flex items-center justify-between">
        <div className={cn("flex items-center gap-2", collapsed && "sr-only")}>
          <img src="/wavenet-icon.png" alt="Wavenet" className="w-6 h-6" />
          <span className="text-sm font-semibold">Wavenet</span>
        </div>
        <button
          aria-label="Toggle sidebar"
          onClick={onToggle}
          className="rounded-md border px-2 py-1 text-xs"
        >
          {collapsed ? "›" : "‹"}
        </button>
      </div>
      <nav className="px-2 space-y-4">
        {nav.map((group) => {
          const filteredItems = filterNavItems(group.items);
          if (filteredItems.length === 0) return null;
          
          return (
            <div key={group.label}>
              {!collapsed && (
                <div className="px-2 mb-1 text-xs text-muted-foreground">
                  {group.label}
                </div>
              )}
              <div className="grid gap-1">
                {filteredItems.map((it) => {
                  const active = pathname?.startsWith(it.href);
                  const Icon = it.icon;
                  
                  if (it.hasChildren && it.children) {
                    const filteredChildren = filterNavItems(it.children);
                    if (filteredChildren.length === 0) return null;
                    
                    return (
                      <div key={it.href}>
                        <button
                          onClick={() => toggleMenu(it.label)}
                          className={cn(
                            "w-full px-2 py-2 rounded-md hover:bg-accent hover:text-accent-foreground text-sm flex items-center gap-2 interactive",
                            active && "bg-accent text-accent-foreground",
                            collapsed && "justify-center"
                          )}
                        >
                          <Icon className="h-4 w-4 flex-shrink-0" />
                          {!collapsed && (
                            <>
                              <span className="flex-1 text-left">{it.label}</span>
                              {openMenus[it.label] ? (
                                <ChevronUp className="h-4 w-4" />
                              ) : (
                                <ChevronDown className="h-4 w-4" />
                              )}
                            </>
                          )}
                        </button>
                        {openMenus[it.label] && !collapsed && (
                          <div className="ml-6 mt-1 space-y-1">
                            {filteredChildren.map((child) => {
                              const childActive = pathname === child.href;
                              const ChildIcon = child.icon;
                              return (
                                <Link
                                  key={child.href}
                                  href={child.href}
                                  className={cn(
                                    "px-2 py-1 rounded-md hover:bg-accent hover:text-accent-foreground text-sm flex items-center gap-2 interactive",
                                    childActive && "bg-accent text-accent-foreground"
                                  )}
                                >
                                  <ChildIcon className="h-3 w-3 flex-shrink-0" />
                                  <span>{child.label}</span>
                                </Link>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  }
                  
                  return (
                    <Link
                      key={it.href}
                      href={it.href}
                      className={cn(
                        "px-2 py-2 rounded-md hover:bg-accent hover:text-accent-foreground text-sm flex items-center gap-2 interactive premium-nav-item",
                        active && "bg-accent text-accent-foreground active-nav-item",
                        collapsed && "justify-center"
                      )}
                    >
                      <Icon className="h-4 w-4 flex-shrink-0" />
                      {!collapsed && <span>{it.label}</span>}
                    </Link>
                  );
                })}
              </div>
            </div>
          );
        })}
      </nav>
    </aside>
  );
}