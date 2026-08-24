import { CalendarDaysIcon } from "lucide-react"
import { toast } from "sonner"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { Switch } from "@/components/ui/switch"
import { AppShell } from "@/modules/shared"

import { useCalendarSettings } from "../hooks/use-calendar-settings"
import { useSaveCalendarSettings } from "../hooks/use-save-calendar-settings"

export function AttendanceSettingsPage() {
  const settingsQuery = useCalendarSettings()
  const saveMutation = useSaveCalendarSettings()
  const showWeekends = settingsQuery.data?.showWeekends ?? false

  async function handleShowWeekendsChange(checked: boolean) {
    try {
      await saveMutation.mutateAsync({ showWeekends: checked })
      toast.success(checked ? "Fines de semana visibles en el calendario" : "Solo días de semana")
    } catch {
      toast.error("No se pudo guardar el ajuste")
    }
  }

  return (
    <AppShell>
      <div className="flex flex-1 flex-col gap-6 p-6">
        <div>
          <h1 className="text-2xl font-bold">Asistencia</h1>
          <p className="text-muted-foreground">Ajustes del calendario de asistencia.</p>
        </div>

        <Card className="max-w-2xl">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CalendarDaysIcon className="size-4 text-primary" />
              Calendario
            </CardTitle>
            <CardDescription>Preferencias de la planilla mensual de asistencia.</CardDescription>
          </CardHeader>
          <CardContent>
            {settingsQuery.isPending ? (
              <Skeleton className="h-14 w-full rounded-md" />
            ) : (
              <div className="flex items-center justify-between gap-4 rounded-md border bg-muted/40 px-3 py-2.5">
                <span className="flex flex-col gap-0.5">
                  <span className="text-sm font-medium">Mostrar fines de semana</span>
                  <span className="text-xs text-muted-foreground">
                    Incluye sábados y domingos como columnas del calendario.
                  </span>
                </span>
                <Switch
                  checked={showWeekends}
                  aria-label="Mostrar fines de semana"
                  onCheckedChange={(checked) => void handleShowWeekendsChange(checked === true)}
                  disabled={saveMutation.isPending}
                />
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AppShell>
  )
}
