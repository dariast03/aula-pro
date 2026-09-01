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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { formatDbError } from "@/lib/db/errors"

import { useCreateGradeCategory } from "../../hooks/use-create-grade-category"
import { useUpdateGradeCategory } from "../../hooks/use-update-grade-category"
import type { GradeCategoryRow } from "../../lib/api"

interface CategoryDialogProps {
  courseId: number
  parentCategoryId: number | null
  category?: GradeCategoryRow | null
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function CategoryDialog({
  courseId,
  parentCategoryId,
  category,
  open,
  onOpenChange,
}: CategoryDialogProps) {
  const isEditing = !!category
  const [name, setName] = useState(category?.name ?? "")
  const [maxScore, setMaxScore] = useState(String(category?.maxScore ?? 100))
  const [aggregationMethod, setAggregationMethod] = useState<"AVERAGE" | "SUM">(
    category?.aggregationMethod ?? "AVERAGE"
  )

  const createMutation = useCreateGradeCategory(courseId)
  const updateMutation = useUpdateGradeCategory(courseId)

  useEffect(() => {
    if (open) {
      if (category) {
        setName(category.name)
        setMaxScore(String(category.maxScore))
        setAggregationMethod(category.aggregationMethod)
      } else {
        setName("")
        setMaxScore("100")
        setAggregationMethod("AVERAGE")
      }
    }
  }, [open, category])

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
      if (isEditing && category) {
        await updateMutation.mutateAsync({
          id: category.id,
          name: trimmed,
          maxScore: max,
          aggregationMethod,
        })
        toast.success("Grupo actualizado")
      } else {
        await createMutation.mutateAsync({
          parentCategoryId,
          name: trimmed,
          maxScore: max,
          aggregationMethod,
        })
        toast.success("Grupo creado")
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
          <DialogTitle>{isEditing ? "Editar grupo" : "Nuevo grupo"}</DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Actualiza el nombre, puntaje y método de cálculo del grupo."
              : parentCategoryId === null
                ? "Crea un grupo raíz para organizar tus evaluaciones."
                : "Crea un subgrupo dentro del grupo seleccionado."}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <Label htmlFor="category-name">Nombre</Label>
            <Input
              id="category-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={parentCategoryId === null ? "Ej: Primer trimestre" : "Ej: Prácticas"}
              autoFocus
            />
          </div>
          <div className="flex gap-4">
            <div className="flex flex-1 flex-col gap-2">
              <Label htmlFor="category-max">Puntaje máximo</Label>
              <Input
                id="category-max"
                type="number"
                min={1}
                value={maxScore}
                onChange={(e) => setMaxScore(e.target.value)}
              />
            </div>
            <div className="flex flex-1 flex-col gap-2">
              <Label>Método</Label>
              <Select
                value={aggregationMethod}
                onValueChange={(v) => setAggregationMethod(v as "AVERAGE" | "SUM")}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="AVERAGE">Promedio</SelectItem>
                  <SelectItem value="SUM">Suma</SelectItem>
                </SelectContent>
              </Select>
            </div>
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
