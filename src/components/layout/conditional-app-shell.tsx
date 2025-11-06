"use client";
import { usePathname } from "next/navigation";
import { AppShell } from "@/components/layout/app-shell";
import { useAuth } from "@/components/providers/auth-provider";
import { useEffect, useState } from "react";

export function ConditionalAppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { isAuthenticated } = useAuth();
  const [mounted, setMounted] = useState(false);
  
  useEffect(() => {
    setMounted(true);
  }, []);

  // Routes that should NOT have the AppShell (sidebar/topbar)
  const publicRoutes = ['/login'];
  const isPublicRoute = publicRoutes.includes(pathname);
  
  // Don't render anything until mounted to prevent hydration mismatch
  if (!mounted) {
    return <div>{children}</div>;
  }
  
  // For login page or when not authenticated, don't show AppShell
  if (isPublicRoute || !isAuthenticated) {
    return <div>{children}</div>;
  }
  
  // For authenticated dashboard routes, show AppShell
  return <AppShell>{children}</AppShell>;
}