"use client"

import { GripVerticalIcon, PencilIcon, Trash2Icon } from "lucide-react"
import { useState } from "react"
import { toast } from "sonner"

import { SortableItem, SortableItemHandle } from "@/components/reui/sortable"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { formatDbError } from "@/lib/db/errors"

import { useDeleteGradeItem } from "../../hooks/use-delete-grade-item"
import type { GradeItemRow } from "../../lib/api"
import { ItemDialog } from "./item-dialog"

export function GradeItemRow({ courseId, item }: { courseId: number; item: GradeItemRow }) {
  const [editOpen, setEditOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const deleteMutation = useDeleteGradeItem(courseId)

  async function handleDelete() {
    try {
      await deleteMutation.mutateAsync(item.id)
      toast.success("Evaluación eliminada")
      setDeleteOpen(false)
    } catch (error) {
      toast.error(formatDbError(error))
    }
  }

  return (
    <>
      <SortableItem value={`item-${item.id}`}>
        <div className="flex items-center gap-2 rounded-xl border bg-card px-2 py-2 shadow-sm">
          <SortableItemHandle className="cursor-grab p-1 text-muted-foreground hover:text-foreground">
            <GripVerticalIcon className="size-3.5" />
          </SortableItemHandle>
          <span className="flex-1 truncate text-sm">{item.name}</span>
          <Badge variant="secondary" className="font-mono text-xs">
            {item.maxScore} pts
          </Badge>
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={() => setEditOpen(true)}
            aria-label="Editar"
          >
            <PencilIcon className="size-3.5" />
          </Button>
          <Popover open={deleteOpen} onOpenChange={setDeleteOpen}>
            <PopoverTrigger
              render={<Button variant="ghost" size="icon-sm" aria-label="Eliminar" />}
            >
              <Trash2Icon className="size-3.5" />
            </PopoverTrigger>
            <PopoverContent align="end" className="w-64">
              <p className="text-sm font-medium">¿Eliminar evaluación?</p>
              <p className="text-sm text-muted-foreground">
                Se eliminará &quot;{item.name}&quot; y sus calificaciones.
              </p>
              <div className="flex justify-end gap-2 pt-2">
                <Button variant="outline" size="sm" onClick={() => setDeleteOpen(false)}>
                  Cancelar
                </Button>
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => void handleDelete()}
                  disabled={deleteMutation.isPending}
                >
                  Eliminar
                </Button>
              </div>
            </PopoverContent>
          </Popover>
        </div>
      </SortableItem>
      <ItemDialog
        courseId={courseId}
        gradeCategoryId={item.gradeCategoryId}
        item={item}
        open={editOpen}
        onOpenChange={setEditOpen}
      />
    </>
  )
}
