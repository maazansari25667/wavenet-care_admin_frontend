"use client";
import { useState, useRef, useEffect } from "react";
import { useAuth } from "@/components/providers/auth-provider";

export function UserMenu() {
  const [open, setOpen] = useState(false);
  const { user, logout } = useAuth();
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    if (open) {
      document.addEventListener("mousedown", handleClickOutside);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [open]);
  
  return (
    <div className="relative" ref={menuRef}>
      <button
        onClick={() => setOpen((o) => !o)}
        className="rounded-md border px-2 py-1 text-sm"
        aria-haspopup="menu"
        aria-expanded={open}
      >
        {user?.email || "User"}
      </button>
      {open && (
        <div
          className="absolute right-0 mt-2 w-40 rounded-md border bg-popover p-1 shadow-lg z-50"
          role="menu"
        >
          <button className="w-full text-left px-2 py-1 rounded hover:bg-accent">Profile</button>
          <button 
            onClick={() => {
              logout();
              setOpen(false);
            }}
            className="w-full text-left px-2 py-1 rounded hover:bg-accent"
          >
            Sign out
          </button>
        </div>
      )}
    </div>
  );
}