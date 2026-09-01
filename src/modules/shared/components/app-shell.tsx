import type { CSSProperties, ReactNode } from "react"

import { AppSidebar } from "@/components/app-sidebar"
import { SiteHeader } from "@/components/site-header"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { TooltipProvider } from "@/components/ui/tooltip"

const shellStyle = {
  "--sidebar-width": "calc(var(--spacing) * 68)",
} as CSSProperties

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <TooltipProvider>
      <SidebarProvider style={shellStyle}>
        <AppSidebar />
        <SidebarInset className="min-w-0 overflow-x-clip">
          <SiteHeader />
          <div className="min-h-0 min-w-0 flex-1 overflow-x-hidden p-4 md:p-6">
            {children}
          </div>
        </SidebarInset>
      </SidebarProvider>
    </TooltipProvider>
  )
}
