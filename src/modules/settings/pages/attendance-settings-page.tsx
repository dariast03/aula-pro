import { PlusIcon } from "lucide-react"
import { useState } from "react"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { AppShell } from "@/modules/shared"

import { AttendanceStatusDialog } from "../components/attendance-statuses/attendance-status-dialog"
import { AttendanceStatusSortableList } from "../components/attendance-statuses/attendance-status-sortable-list"

export function AttendanceSettingsPage() {
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingStatus, setEditingStatus] = useState<{
    id: number
    name: string
    shortName: string | null
    color: string | null
  } | null>(null)

  function handleCreate() {
    setEditingStatus(null)
    setDialogOpen(true)
  }

  function handleEdit(status: {
    id: number
    name: string
    shortName: string | null
    color: string | null
  }) {
    setEditingStatus(status)
    setDialogOpen(true)
  }

  return (
    <AppShell>
      <div className="flex flex-1 flex-col gap-6 p-6">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold">Asistencia</h1>
            <p className="text-muted-foreground">
              Configura los estados de asistencia. Arrastra para ordenar cómo aparecen al tomar
              asistencia.
            </p>
          </div>
          <Button onClick={handleCreate}>
            <PlusIcon />
            Nuevo estado
          </Button>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Estados</CardTitle>
            <CardDescription>
              Nombre, versión corta y color. El orden afecta los botones al tomar asistencia.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <AttendanceStatusSortableList onEdit={handleEdit} />
          </CardContent>
        </Card>

        <AttendanceStatusDialog
          open={dialogOpen}
          onOpenChange={(open) => {
            setDialogOpen(open)
            if (!open) setEditingStatus(null)
          }}
          editingStatus={editingStatus}
        />
      </div>
    </AppShell>
  )
}
