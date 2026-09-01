"use client"

import { useEffect, useState } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { formatDbError } from "@/lib/db/errors"

import { useCreateGradeItem } from "../../hooks/use-create-grade-item"
import { useUpdateGradeItem } from "../../hooks/use-update-grade-item"
import type { GradeItemRow } from "../../lib/api"

interface ItemDialogProps {
  courseId: number
  gradeCategoryId: number
  item?: GradeItemRow | null
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function ItemDialog({
  courseId,
  gradeCategoryId,
  item,
  open,
  onOpenChange,
}: ItemDialogProps) {
  const isEditing = !!item
  const [name, setName] = useState(item?.name ?? "")
  const [maxScore, setMaxScore] = useState(String(item?.maxScore ?? 100))

  const createMutation = useCreateGradeItem(courseId)
  const updateMutation = useUpdateGradeItem(courseId)

  useEffect(() => {
    if (open) {
      if (item) {
        setName(item.name)
        setMaxScore(String(item.maxScore))
      } else {
        setName("")
        setMaxScore("100")
      }
    }
  }, [open, item])

  const handleOpenChange = (next: boolean) => {
    onOpenChange(next)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const trimmed = name.trim()
    if (!trimmed) {
      toast.error("El nombre es requerido")
      return
    }
    const max = Number(maxScore)
    if (!Number.isFinite(max) || max <= 0) {
      toast.error("Puntaje máximo inválido")
      return
    }
    try {
      if (isEditing && item) {
        await updateMutation.mutateAsync({ id: item.id, name: trimmed, maxScore: max })
        toast.success("Evaluación actualizada")
      } else {
        await createMutation.mutateAsync({ gradeCategoryId, name: trimmed, maxScore: max })
        toast.success("Evaluación creada")
      }
      onOpenChange(false)
    } catch (error) {
      toast.error(formatDbError(error))
    }
  }

  const pending = createMutation.isPending || updateMutation.isPending

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isEditing ? "Editar evaluación" : "Nueva evaluación"}</DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Actualiza el nombre y puntaje de la evaluación."
              : "Añade una tarea, examen o práctica dentro del grupo."}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <Label htmlFor="item-name">Nombre</Label>
            <Input
              id="item-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ej: Examen parcial, Tarea 1"
              autoFocus
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="item-max">Puntaje máximo</Label>
            <Input
              id="item-max"
              type="number"
              min={1}
              value={maxScore}
              onChange={(e) => setMaxScore(e.target.value)}
            />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? "Guardando…" : isEditing ? "Guardar" : "Crear"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
