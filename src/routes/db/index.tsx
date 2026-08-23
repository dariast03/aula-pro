import { createFileRoute } from "@tanstack/react-router"
import { DatabaseZapIcon, FileClockIcon } from "lucide-react"
import type { CSSProperties } from "react"

import { AppSidebar } from "@/components/app-sidebar"
import { SyncCard } from "@/components/db/sync-card"
import { TodoPanel } from "@/components/db/todo-panel"
import { SiteHeader } from "@/components/site-header"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { TooltipProvider } from "@/components/ui/tooltip"
import { bundledMigrationCount } from "@/lib/db"

export default function DatabasePage() {
  return (
    <TooltipProvider>
      <SidebarProvider
        style={
          {
            "--sidebar-width": "calc(var(--spacing) * 72)",
            "--header-height": "calc(var(--spacing) * 12)",
          } as CSSProperties
        }
      >
        <AppSidebar variant="inset" />
        <SidebarInset>
          <SiteHeader />
          <div className="flex flex-1 flex-col gap-6 p-6">
            <div className="flex items-center gap-3">
              <DatabaseZapIcon className="size-8 text-primary" />
              <div>
                <h1 className="text-2xl font-bold">Base de datos</h1>
                <p className="text-muted-foreground">
                  Local-first con Drizzle ORM v1 RC + sincronización opcional con Turso
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <Badge variant="outline">1 solo archivo SQLite</Badge>
              <Badge variant="outline">escrituras locales siempre</Badge>
              <Badge variant="outline">drizzle-orm 1.0.0-rc.4</Badge>
              <Badge variant="outline">{bundledMigrationCount} migraciones embebidas</Badge>
            </div>

            <Card className="border-dashed py-3">
              <CardContent className="flex items-center gap-3 px-4 text-xs text-muted-foreground">
                <FileClockIcon className="size-4 shrink-0" />
                <span>
                  Sin vincular trabajas 100% offline. Al vincular Turso, cada sync sube tus cambios
                  y baja los remotos; si estás offline simplemente quedan pendientes de subir.
                </span>
              </CardContent>
            </Card>

            <div className="grid items-start gap-4 lg:grid-cols-5">
              <div className="lg:col-span-3">
                <TodoPanel toastPosition="bottom-right" />
              </div>
              <div className="lg:col-span-2">
                <SyncCard />
              </div>
            </div>
          </div>
        </SidebarInset>
      </SidebarProvider>
    </TooltipProvider>
  )
}

export const Route = createFileRoute("/db/")({
  component: DatabasePage,
  ssr: false,
})
