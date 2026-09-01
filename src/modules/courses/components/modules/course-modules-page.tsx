"use client"

import { useParams } from "@tanstack/react-router"
import { FolderPlusIcon, LayersIcon, PlusIcon } from "lucide-react"
import { useState } from "react"
import { toast } from "sonner"

import { Sortable } from "@/components/reui/sortable"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { formatDbError } from "@/lib/db/errors"

import { useCourseModules } from "../../hooks/use-course-modules"
import { useReorderModules } from "../../hooks/use-reorder-modules"
import type { CourseModuleRow } from "../../lib/api"
import { ModuleDialog } from "./module-dialog"
import { ModuleRow } from "./module-row"

export function CourseModulesPage() {
  const { courseId } = useParams({ from: "/_admin/courses/$courseId" })
  const courseIdNum = Number(courseId)

  const modulesQuery = useCourseModules(courseIdNum)
  const reorderMutation = useReorderModules(courseIdNum)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<CourseModuleRow | null>(null)

  const modules = modulesQuery.data ?? []

  function handleReorder(newOrder: CourseModuleRow[]) {
    void reorderMutation
      .mutateAsync(newOrder.map((m) => m.id))
      .catch((error) => toast.error(formatDbError(error)))
  }

  return (
    <div className="flex max-w-3xl flex-col gap-4">
      <Card>
        <CardHeader className="flex-row items-center justify-between gap-4 space-y-0">
          <div className="flex flex-col gap-1">
            <CardTitle className="flex items-center gap-2">
              <LayersIcon className="size-4 text-muted-foreground" />
              Módulos del curso
            </CardTitle>
            <CardDescription>
              Presiona un módulo para configurar sus grupos y evaluaciones. Arrastra con el asa para
              cambiar el orden.
            </CardDescription>
          </div>
          <Button onClick={() => setDialogOpen(true)} size="sm">
            <PlusIcon className="size-4" /> Nuevo módulo
          </Button>
        </CardHeader>
        <CardContent>
          {modulesQuery.isPending ? (
            <p className="text-sm text-muted-foreground">Cargando módulos…</p>
          ) : modules.length === 0 ? (
            <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed bg-muted/20 px-6 py-12 text-center">
              <p className="max-w-sm text-sm text-muted-foreground">
                Aún no hay módulos. Crea tu primer módulo (ej: “Matemática Aplicada”, “Patronaje”)
                para empezar a configurar sus calificaciones.
              </p>
              <Button onClick={() => setDialogOpen(true)} variant="outline" size="sm">
                <FolderPlusIcon className="size-4" /> Crear primer módulo
              </Button>
            </div>
          ) : (
            <Sortable
              value={modules}
              onValueChange={handleReorder}
              getItemValue={(m) => `module-${m.id}`}
              strategy="vertical"
              className="flex flex-col gap-3"
            >
              {modules.map((module) => (
                <ModuleRow
                  key={module.id}
                  courseId={courseIdNum}
                  module={module}
                  onEdit={(m) => {
                    setEditing(m)
                    setDialogOpen(true)
                  }}
                />
              ))}
            </Sortable>
          )}
        </CardContent>
      </Card>

      <p className="px-1 text-xs text-muted-foreground">
        La asistencia y la matrícula son del curso completo; cada módulo solo define sus notas.
      </p>

      <ModuleDialog
        courseId={courseIdNum}
        module={editing}
        open={dialogOpen}
        onOpenChange={(open) => {
          setDialogOpen(open)
          if (!open) setEditing(null)
        }}
      />
    </div>
  )
}
