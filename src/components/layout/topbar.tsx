"use client";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { UserMenu } from "@/components/user/user-menu";
import { CommandPaletteButton } from "@/components/command/command-palette";

export function Topbar({
  onToggleSidebar,
}: {
  onToggleSidebar?: () => void;
}) {
  return (
    <header className="sticky top-0 z-40 bg-background/80 backdrop-blur supports-[backdrop-filter]:bg-background/60 border-b">
      <div className="h-14 px-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            onClick={onToggleSidebar}
            className="rounded-md border px-2 py-1 text-sm"
            aria-label="Toggle sidebar"
          >
            ☰
          </button>
          <div className="text-sm text-muted-foreground">
            Admin Dashboard
          </div>
        </div>
        <div className="flex items-center gap-2">
          <CommandPaletteButton />
          <ThemeToggle />
          <UserMenu />
        </div>
      </div>
    </header>
  );
}