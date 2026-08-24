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
import { useCreateAttendanceStatus } from "@/modules/courses/hooks/use-create-attendance-status"
import { useUpdateAttendanceStatus } from "@/modules/courses/hooks/use-update-attendance-status"
import { normalizeColor, PRESET_AREA_COLORS } from "@/modules/subjects/lib/color"

interface AttendanceStatusDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  editingStatus: { id: number; name: string; shortName: string | null; color: string | null } | null
}

export function AttendanceStatusDialog({
  open,
  onOpenChange,
  editingStatus,
}: AttendanceStatusDialogProps) {
  const isEdit = editingStatus !== null
  const createMutation = useCreateAttendanceStatus()
  const updateMutation = useUpdateAttendanceStatus()
  const busy = createMutation.isPending || updateMutation.isPending

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Editar estado" : "Nuevo estado"}</DialogTitle>
          <DialogDescription>Configura el nombre, la versión corta y el color.</DialogDescription>
        </DialogHeader>
        <AttendanceStatusForm
          key={editingStatus?.id ?? "create"}
          editingStatus={editingStatus}
          busy={busy}
          onSubmit={async (values) => {
            try {
              if (isEdit && editingStatus) {
                await updateMutation.mutateAsync({
                  id: editingStatus.id,
                  name: values.name,
                  shortName: values.shortName,
                  color: values.color,
                })
                toast.success("Estado actualizado")
              } else {
                await createMutation.mutateAsync({
                  name: values.name,
                  shortName: values.shortName,
                  color: values.color,
                })
                toast.success("Estado creado")
              }
              onOpenChange(false)
            } catch (error) {
              toast.error(formatDbError(error))
            }
          }}
        />
      </DialogContent>
    </Dialog>
  )
}

interface FormValues {
  name: string
  shortName: string
  color: string | null
}

function AttendanceStatusForm({
  editingStatus,
  busy,
  onSubmit,
}: {
  editingStatus: { id: number; name: string; shortName: string | null; color: string | null } | null
  busy: boolean
  onSubmit: (values: {
    name: string
    shortName: string | null
    color: string | null
  }) => Promise<void>
}) {
  const form = useForm({
    defaultValues: {
      name: editingStatus?.name ?? "",
      shortName: editingStatus?.shortName ?? "",
      color: editingStatus?.color ?? null,
    } as FormValues,
    onSubmit: async ({ value }) => {
      await onSubmit({
        name: value.name.trim(),
        shortName: value.shortName.trim() || null,
        color: normalizeColor(value.color),
      })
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
          onChange: ({ value }) => (value.trim().length === 0 ? "Ingresa el nombre" : undefined),
        }}
      >
        {(field) => (
          <div className="flex flex-col gap-2">
            <Label htmlFor={field.name} required>
              Nombre
            </Label>
            <Input
              id={field.name}
              value={field.state.value}
              onBlur={field.handleBlur}
              onChange={(e) => field.handleChange(e.target.value)}
              placeholder="Ej. Presente"
            />
            {field.state.meta.isTouched && field.state.meta.errors.length > 0 ? (
              <p className="text-sm text-destructive">{field.state.meta.errors[0]}</p>
            ) : null}
          </div>
        )}
      </form.Field>

      <form.Field name="shortName">
        {(field) => (
          <div className="flex flex-col gap-2">
            <Label htmlFor={field.name}>Nombre corto</Label>
            <Input
              id={field.name}
              value={field.state.value}
              onBlur={field.handleBlur}
              onChange={(e) => field.handleChange(e.target.value)}
              placeholder="Ej. P"
              maxLength={4}
            />
            <p className="text-xs text-muted-foreground">Una letra para el botón compacto.</p>
          </div>
        )}
      </form.Field>

      <form.Field name="color">
        {(field) => {
          const selected = normalizeColor(field.state.value)
          return (
            <div className="flex flex-col gap-2">
              <Label>Color</Label>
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
                  value={selected ?? "#3b82f6"}
                  onChange={(e) => field.handleChange(e.target.value)}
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
                {selected ? (
                  <span
                    className="ml-auto size-6 rounded-md border"
                    style={{ backgroundColor: selected }}
                  />
                ) : null}
              </div>
            </div>
          )
        }}
      </form.Field>

      <DialogFooter className="mt-2">
        <Button type="submit" disabled={busy}>
          {busy ? <LoaderCircleIcon className="animate-spin" /> : null}
          {editingStatus ? "Guardar cambios" : "Crear estado"}
        </Button>
      </DialogFooter>
    </form>
  )
}
