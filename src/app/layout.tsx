
import "./globals.css";
import { ThemeProvider } from "next-themes";
import { AuthProvider } from "@/components/providers/auth-provider";
import { HydrationProvider } from "@/components/providers/hydration-provider";
import { Toaster } from "@/components/ui/toaster";
import { ConditionalAppShell } from "@/components/layout/conditional-app-shell";

export const metadata = {
  title: "Wavenet Admin Dashboard",
  description: "Wavenet admin dashboard for managing call center operations",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="antialiased" suppressHydrationWarning>
        <HydrationProvider>
          <ThemeProvider
            attribute="class"
            defaultTheme="system"
            enableSystem
            disableTransitionOnChange
            suppressHydrationWarning
          >
            <AuthProvider>
              <ConditionalAppShell>{children}</ConditionalAppShell>
              <Toaster />
            </AuthProvider>
          </ThemeProvider>
        </HydrationProvider>
      </body>
    </html>
  );
}

