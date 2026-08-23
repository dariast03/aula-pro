import { Settings2Icon } from "lucide-react"

import { Card, CardContent } from "@/components/ui/card"
import { AppShell } from "@/modules/shared"

import { SyncSection } from "../components/sync-section"

export function SettingsPage() {
  return (
    <AppShell>
      <div className="flex flex-1 flex-col gap-6 p-6">
        <div className="flex items-center gap-3">
          <Settings2Icon className="size-8 text-primary" />
          <div>
            <h1 className="text-2xl font-bold">Configuración</h1>
            <p className="text-muted-foreground">
              Sincronización en la nube y preferencias de tu aula
            </p>
          </div>
        </div>

        <div className="flex max-w-2xl flex-col gap-4">
          <SyncSection />
          <Card className="border-dashed py-3">
            <CardContent className="px-4 text-xs text-muted-foreground">
              Tus credenciales de Turso se guardan cifradas en el almacén seguro del equipo. Al
              vincular, se crea un respaldo local automático antes de sincronizar por primera vez.
            </CardContent>
          </Card>
        </div>
      </div>
    </AppShell>
  )
}
