import { useForm } from "@tanstack/react-form"
import { LoaderCircleIcon } from "lucide-react"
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
import { cn } from "@/lib/utils"

import { useCategoryDialog } from "../../hooks/use-category-dialog"
import { useCreateCategory } from "../../hooks/use-create-category"
import { useUpdateCategory } from "../../hooks/use-update-category"
import { normalizeColor, PRESET_AREA_COLORS } from "../../lib/color"
import type { CategoryRow } from "../../lib/types"

interface CategoryDialogsProps {
  /** Todas las creaciones de esta página cuelgan de esta categoría (null = raíz). */
  parentCategoryId: number | null
}

export function CategoryDialogs({ parentCategoryId }: CategoryDialogsProps) {
  const { open, currentRow, setOpen } = useCategoryDialog()

  return (
    <Dialog open={open !== null} onOpenChange={(nextOpen) => setOpen(nextOpen ? open : null)}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{open === "edit" ? "Editar área" : "Nueva área"}</DialogTitle>
          <DialogDescription>Las áreas son las asignaturas que dictas.</DialogDescription>
        </DialogHeader>
        {open !== null ? (
          <CategoryFormDialogBody
            key={`${open}-${currentRow?.id ?? "create"}`}
            mode={open}
            row={currentRow}
            parentCategoryId={parentCategoryId}
            onOpenChange={setOpen}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  )
}

interface CategoryFormDialogBodyProps {
  mode: "create" | "edit"
  row: CategoryRow | null
  parentCategoryId: number | null
  onOpenChange: (open: "create" | "edit" | null) => void
}

function CategoryFormDialogBody({
  mode,
  row,
  parentCategoryId,
  onOpenChange,
}: CategoryFormDialogBodyProps) {
  const isEdit = mode === "edit"
  const createMutation = useCreateCategory()
  const updateMutation = useUpdateCategory()
  const busy = createMutation.isPending || updateMutation.isPending

  const form = useForm({
    defaultValues: {
      name: row?.name ?? "",
      color: row?.color ?? null,
    },
    onSubmit: async ({ value }) => {
      const color = normalizeColor(value.color)
      try {
        if (isEdit && row) {
          await updateMutation.mutateAsync({
            id: row.id,
            name: value.name,
            parentCategoryId: row.parentCategoryId,
            color,
          })
          toast.success("Área actualizada")
        } else {
          await createMutation.mutateAsync({
            name: value.name,
            parentCategoryId,
            color,
          })
          toast.success("Área creada")
        }
        onOpenChange(null)
      } catch (error) {
        toast.error(formatDbError(error))
      }
    },
  })

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault()
        event.stopPropagation()
        void form.handleSubmit()
      }}
    >
      <form.Field
        name="name"
        validators={{
          onChange: ({ value }) =>
            value.trim().length === 0 ? "Ingresa el nombre del área" : undefined,
        }}
      >
        {(field) => (
          <div className="flex flex-col gap-2">
            <Label htmlFor={field.name} required>
              Nombre
            </Label>
            <Input
              id={field.name}
              name={field.name}
              placeholder="Ej. Confección textil"
              value={field.state.value}
              onBlur={field.handleBlur}
              onChange={(event) => field.handleChange(event.target.value)}
            />
            {field.state.meta.isTouched && field.state.meta.errors.length > 0 ? (
              <p className="text-sm text-destructive">{field.state.meta.errors[0]}</p>
            ) : null}
          </div>
        )}
      </form.Field>
      <form.Field name="color">
        {(field) => {
          const selected = normalizeColor(field.state.value)
          return (
            <div className="flex flex-col gap-2">
              <Label htmlFor={field.name}>Color</Label>
              <div className="flex flex-wrap gap-1.5">
                {PRESET_AREA_COLORS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    aria-label={`Color ${preset}`}
                    onClick={() => field.handleChange(preset)}
                    className={cn(
                      "size-6 rounded-md border border-black/10 transition-transform hover:scale-110",
                      selected === preset &&
                        "ring-2 ring-ring ring-offset-2 ring-offset-card dark:ring-offset-card"
                    )}
                    style={{ backgroundColor: preset }}
                  />
                ))}
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  aria-label="Color personalizado"
                  value={selected ?? "#6366f1"}
                  onChange={(event) => field.handleChange(event.target.value)}
                  className="size-8 cursor-pointer rounded-md border bg-transparent p-0.5"
                />
                {selected ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => field.handleChange(null)}
                  >
                    Sin color
                  </Button>
                ) : (
                  <span className="text-xs text-muted-foreground">Opcional</span>
                )}
              </div>
            </div>
          )
        }}
      </form.Field>
      <DialogFooter className="mt-2">
        <Button type="button" variant="ghost" onClick={() => onOpenChange(null)} disabled={busy}>
          Cancelar
        </Button>
        <Button type="submit" disabled={busy}>
          {busy ? <LoaderCircleIcon className="animate-spin" /> : null}
          {isEdit ? "Guardar cambios" : "Crear área"}
        </Button>
      </DialogFooter>
    </form>
  )
}
