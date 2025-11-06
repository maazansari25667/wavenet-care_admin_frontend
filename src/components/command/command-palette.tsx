"use client";
import * as React from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";

export function CommandPaletteButton() {
  const [open, setOpen] = React.useState(false);

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const items = [
    { label: "Dashboard", href: "/dashboard" },
    { label: "Agents", href: "/agents" },
    { label: "Call Logs", href: "/call-logs" },
    { label: "Companies", href: "/companies" },
    { label: "SIP Settings", href: "/sip-settings" },
    { label: "Subscriptions", href: "/subscriptions" },
    { label: "SMS", href: "/sms" },
    { label: "IVR Management", href: "/ivr-management" },
    { label: "Error Reports", href: "/error-reports" },
    { label: "System Status", href: "/system-status" },
    { label: "Manage Users", href: "/user-management" },
    { label: "Themes", href: "/themes" },
    { label: "CRM", href: "/crm" },
    { label: "Auto Dialer", href: "/crm/autodialer" },
    { label: "Leads", href: "/crm/leads" },
    { label: "Appointments", href: "/crm/appointments" },
    { label: "Employee", href: "/crm/company-members" },
    { label: "CRM Status", href: "/crm/crm-status" },
    { label: "Services", href: "/crm/crm-services" },
    { label: "Settings", href: "/settings" },
    { label: "Settings Manager", href: "/settings/settings-manager" },
  ];

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="rounded-md border px-2 py-1 text-sm"
      >
        ⌘K
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Quick Navigation</DialogTitle>
          </DialogHeader>
          <Input placeholder="Search or jump to…" />
          <div className="grid gap-1 mt-2">
            {items.map((item) => (
              <button
                key={item.href}
                onClick={() => {
                  window.location.href = item.href;
                  setOpen(false);
                }}
                className="text-left px-2 py-1 rounded hover:bg-accent"
              >
                {item.label}
              </button>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}