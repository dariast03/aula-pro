"use client"

import { useNavigate } from "@tanstack/react-router"
import {
  ChevronRightIcon,
  GripVerticalIcon,
  LayersIcon,
  PencilIcon,
  Trash2Icon,
} from "lucide-react"
import { useState } from "react"
import { toast } from "sonner"

import { SortableItem, SortableItemHandle } from "@/components/reui/sortable"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { formatDbError } from "@/lib/db/errors"

import { useDeleteCourseModule } from "../../hooks/use-delete-course-module"
import type { CourseModuleRow } from "../../lib/api"

interface ModuleRowProps {
  courseId: number
  module: CourseModuleRow
  onEdit: (module: CourseModuleRow) => void
}

export function ModuleRow({ courseId, module, onEdit }: ModuleRowProps) {
  const [deleteOpen, setDeleteOpen] = useState(false)
  const deleteMutation = useDeleteCourseModule(courseId)
  const navigate = useNavigate()

  const groupCount = module.categoryCount
  const itemCount = module.itemCount

  async function handleDelete() {
    try {
      await deleteMutation.mutateAsync(module.id)
      toast.success("Módulo eliminado")
      setDeleteOpen(false)
    } catch (error) {
      toast.error(formatDbError(error))
    }
  }

  return (
    <>
      <SortableItem value={`module-${module.id}`}>
        <Card className="py-0">
          <CardContent className="flex items-center gap-3 p-3">
            <SortableItemHandle className="cursor-grab p-1 text-muted-foreground hover:text-foreground">
              <GripVerticalIcon className="size-5" />
            </SortableItemHandle>
            <button
              type="button"
              className="flex min-w-0 flex-1 items-center gap-3 rounded-lg px-1 py-1 text-left hover:bg-muted"
              onClick={() =>
                void navigate({
                  to: "/courses/$courseId/modules/$moduleId",
                  params: { courseId: String(courseId), moduleId: String(module.id) },
                })
              }
              aria-label={`Abrir ${module.name}`}
            >
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <LayersIcon className="size-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-base font-semibold">{module.name}</span>
                <span className="block text-sm text-muted-foreground">
                  {groupCount > 0
                    ? `${groupCount} grupo${groupCount === 1 ? "" : "s"} · ${itemCount} evaluación${itemCount === 1 ? "" : "es"}`
                    : "Sin estructura configurada"}
                </span>
              </span>
            </button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() =>
                void navigate({
                  to: "/courses/$courseId/modules/$moduleId",
                  params: { courseId: String(courseId), moduleId: String(module.id) },
                })
              }
              aria-label={`Abrir ${module.name}`}
            >
              <ChevronRightIcon className="size-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => onEdit(module)}
              aria-label={`Editar ${module.name}`}
            >
              <PencilIcon className="size-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setDeleteOpen(true)}
              aria-label={`Eliminar ${module.name}`}
            >
              <Trash2Icon className="size-4" />
            </Button>
          </CardContent>
        </Card>
      </SortableItem>

      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>¿Eliminar módulo?</DialogTitle>
            <DialogDescription>
              Se eliminará &quot;{module.name}&quot; del curso. La estructura y notas de este módulo
              se eliminan junto con él.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteOpen(false)}>
              Cancelar
            </Button>
            <Button
              variant="destructive"
              onClick={() => void handleDelete()}
              disabled={deleteMutation.isPending}
            >
              Eliminar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
