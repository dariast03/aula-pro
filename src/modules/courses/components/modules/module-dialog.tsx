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

import { useCreateCourseModule } from "../../hooks/use-create-course-module"
import { useUpdateCourseModule } from "../../hooks/use-update-course-module"

interface ModuleDialogProps {
  courseId: number
  module?: { id: number; name: string } | null
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function ModuleDialog({ courseId, module, open, onOpenChange }: ModuleDialogProps) {
  const isEditing = !!module
  const [name, setName] = useState("")

  const createMutation = useCreateCourseModule(courseId)
  const updateMutation = useUpdateCourseModule(courseId)

  useEffect(() => {
    if (open) {
      setName(module?.name ?? "")
    }
  }, [open, module])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const trimmed = name.trim()
    if (!trimmed) {
      toast.error("El nombre es requerido")
      return
    }
    try {
      if (isEditing && module) {
        await updateMutation.mutateAsync({ id: module.id, name: trimmed })
        toast.success("Módulo actualizado")
      } else {
        await createMutation.mutateAsync(trimmed)
        toast.success("Módulo creado")
      }
      onOpenChange(false)
    } catch (error) {
      toast.error(formatDbError(error))
    }
  }

  const pending = createMutation.isPending || updateMutation.isPending

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isEditing ? "Editar módulo" : "Nuevo módulo"}</DialogTitle>
          <DialogDescription>
            Cada módulo tiene su propia estructura de calificaciones y notas.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <Label htmlFor="module-name">Nombre</Label>
            <Input
              id="module-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ej: Matemática Aplicada, Patronaje"
              autoFocus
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
