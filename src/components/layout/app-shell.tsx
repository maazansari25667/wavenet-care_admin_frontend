"use client";
import { Sidebar } from "@/components/layout/sidebar";
import { Topbar } from "@/components/layout/topbar";
import { AppBackground } from "@/components/layout/app-background";
import { PageMotion } from "@/components/motion/page-motion";
import { cn } from "@/lib/utils";
import { useState } from "react";

export function AppShell({ children }: { children: React.ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <div className="min-h-dvh w-full bg-background text-foreground">
      <AppBackground />
      <div className="flex">
        <Sidebar
          collapsed={collapsed}
          onToggle={() => setCollapsed((v) => !v)}
        />
        <div className={cn("flex-1 min-w-0")}>
          <Topbar onToggleSidebar={() => setCollapsed((v) => !v)} />
          <main className="p-6">
            <PageMotion>{children}</PageMotion>
          </main>
        </div>
      </div>
    </div>
  );
}