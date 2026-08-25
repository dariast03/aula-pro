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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { formatDbError } from "@/lib/db/errors"

import { useCreateStudent } from "../../hooks/use-create-student"
import { useStudentDialog } from "../../hooks/use-student-dialog"
import { useUpdateStudent } from "../../hooks/use-update-student"
import type { StudentRow } from "../../lib/types"

export function StudentDialogs() {
  const { open, currentRow, setOpen } = useStudentDialog()

  return (
    <Dialog open={open !== null} onOpenChange={(nextOpen) => setOpen(nextOpen ? open : null)}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{open === "edit" ? "Editar estudiante" : "Nuevo estudiante"}</DialogTitle>
          <DialogDescription>
            Los estudiantes se cargan una vez y luego los matriculas en tus cursos.
          </DialogDescription>
        </DialogHeader>
        {open !== null ? (
          <StudentFormDialogBody
            key={currentRow?.id ?? "create"}
            mode={open}
            row={currentRow}
            onOpenChange={setOpen}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  )
}

interface StudentFormDialogBodyProps {
  mode: "create" | "edit"
  row: StudentRow | null
  onOpenChange: (open: "create" | "edit" | null) => void
}

function requiredText(value: string, message: string) {
  return value.trim().length === 0 ? message : undefined
}

function StudentFormDialogBody({ mode, row, onOpenChange }: StudentFormDialogBodyProps) {
  const isEdit = mode === "edit"
  const createMutation = useCreateStudent()
  const updateMutation = useUpdateStudent()
  const busy = createMutation.isPending || updateMutation.isPending

  const form = useForm({
    defaultValues: {
      firstName: row?.firstName ?? "",
      lastName: row?.lastName ?? "",
      motherLastName: row?.motherLastName ?? "",
      documentNumber: row?.documentNumber ?? "",
      rude: row?.rude ?? "",
      sex: row?.sex ?? "",
    },
    onSubmit: async ({ value }) => {
      try {
        if (isEdit && row) {
          await updateMutation.mutateAsync({
            id: row.id,
            firstName: value.firstName,
            lastName: value.lastName,
            motherLastName: value.motherLastName,
            documentNumber: value.documentNumber,
            rude: value.rude,
            sex: value.sex,
          })
          toast.success("Estudiante actualizado")
        } else {
          await createMutation.mutateAsync({
            firstName: value.firstName,
            lastName: value.lastName,
            motherLastName: value.motherLastName,
            documentNumber: value.documentNumber,
            rude: value.rude,
            sex: value.sex,
          })
          toast.success("Estudiante creado")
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
        name="firstName"
        validators={{
          onChange: ({ value }) => requiredText(value, "Ingresa el nombre"),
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
              placeholder="Ej. María"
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
      <form.Field
        name="lastName"
        validators={{
          onChange: ({ value }) => requiredText(value, "Ingresa el apellido paterno"),
        }}
      >
        {(field) => (
          <div className="flex flex-col gap-2">
            <Label htmlFor={field.name} required>
              Apellido paterno
            </Label>
            <Input
              id={field.name}
              name={field.name}
              placeholder="Ej. González"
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
      <form.Field name="motherLastName">
        {(field) => (
          <div className="flex flex-col gap-2">
            <Label htmlFor={field.name}>Apellido materno</Label>
            <Input
              id={field.name}
              name={field.name}
              placeholder="Ej. Pérez"
              value={field.state.value}
              onBlur={field.handleBlur}
              onChange={(event) => field.handleChange(event.target.value)}
            />
          </div>
        )}
      </form.Field>
      <div className="grid grid-cols-2 gap-3">
        <form.Field name="documentNumber">
          {(field) => (
            <div className="flex flex-col gap-2">
              <Label htmlFor={field.name}>CI</Label>
              <Input
                id={field.name}
                name={field.name}
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(event) => field.handleChange(event.target.value)}
              />
            </div>
          )}
        </form.Field>
        <form.Field name="rude">
          {(field) => (
            <div className="flex flex-col gap-2">
              <Label htmlFor={field.name}>Rude</Label>
              <Input
                id={field.name}
                name={field.name}
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(event) => field.handleChange(event.target.value)}
              />
            </div>
          )}
        </form.Field>
      </div>
      <form.Field name="sex">
        {(field) => (
          <div className="flex flex-col gap-2">
            <Label htmlFor={field.name}>Sexo</Label>
            <Select
              value={field.state.value === "" ? "none" : field.state.value}
              onValueChange={(nextValue) =>
                field.handleChange(!nextValue || nextValue === "none" ? "" : nextValue)
              }
            >
              <SelectTrigger id={field.name} className="w-full">
                <SelectValue placeholder="Sin especificar">
                  {(value: string | null) =>
                    value === "M" ? "Masculino" : value === "F" ? "Femenino" : "Sin especificar"
                  }
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Sin especificar</SelectItem>
                <SelectItem value="M">Masculino</SelectItem>
                <SelectItem value="F">Femenino</SelectItem>
              </SelectContent>
            </Select>
          </div>
        )}
      </form.Field>
      <DialogFooter className="mt-2">
        <Button type="button" variant="ghost" onClick={() => onOpenChange(null)} disabled={busy}>
          Cancelar
        </Button>
        <Button type="submit" disabled={busy}>
          {busy ? <LoaderCircleIcon className="animate-spin" /> : null}
          {isEdit ? "Guardar cambios" : "Crear estudiante"}
        </Button>
      </DialogFooter>
    </form>
  )
}
