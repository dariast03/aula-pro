import { createFileRoute } from "@tanstack/react-router"
import { DatabaseZapIcon, FileClockIcon } from "lucide-react"

import { TodoPanel } from "@/components/db/todo-panel"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { bundledMigrationCount } from "@/lib/db"
import { AppShell } from "@/modules/shared"

export default function DatabasePage() {
  return (
    <AppShell>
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
              Sin vincular trabajas 100% offline. Vincula Turso desde Configuración para mantener
              una copia sincronizada en la nube.
            </span>
          </CardContent>
        </Card>

        <div className="mx-auto w-full max-w-xl">
          <TodoPanel toastPosition="bottom-right" />
        </div>
      </div>
    </AppShell>
  )
}

export const Route = createFileRoute("/db/")({
  component: DatabasePage,
  ssr: false,
})
