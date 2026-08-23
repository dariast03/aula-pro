import { useForm } from "@tanstack/react-form"
import { SchoolIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

import type { InstitutionInput } from "../lib/types"
import { requiredText } from "../lib/validation"

interface StepInstitutionFormProps {
  value: InstitutionInput
  onBack: () => void
  onSubmit: (value: InstitutionInput) => void
}

export function StepInstitutionForm({ value, onBack, onSubmit }: StepInstitutionFormProps) {
  const form = useForm({
    defaultValues: value,
    onSubmit: ({ value: nextValue }) => onSubmit(nextValue),
  })

  return (
    <form
      className="flex flex-col gap-6"
      onSubmit={(event) => {
        event.preventDefault()
        event.stopPropagation()
        void form.handleSubmit()
      }}
    >
      <CardHeader className="px-0">
        <CardTitle className="flex items-center gap-2">
          <SchoolIcon className="size-5 text-primary" />
          Tu institución
        </CardTitle>
        <CardDescription>
          El colegio o centro donde dictas clases. Podrás agregar más instituciones después.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4 px-0">
        <form.Field
          name="name"
          validators={{
            onChange: ({ value }) => requiredText(value, "Ingresa el nombre de la institución"),
          }}
        >
          {(field) => (
            <div className="flex flex-col gap-2">
              <Label htmlFor={field.name}>Nombre de la institución</Label>
              <Input
                id={field.name}
                name={field.name}
                placeholder="Ej. Instituto Tecnológico Central"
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
        <form.Field name="legalName">
          {(field) => (
            <div className="flex flex-col gap-2">
              <Label htmlFor={field.name}>Razón social (opcional)</Label>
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
        <form.Field name="directorName">
          {(field) => (
            <div className="flex flex-col gap-2">
              <Label htmlFor={field.name}>Nombre del director/a (opcional)</Label>
              <Input
                id={field.name}
                name={field.name}
                placeholder="Para documentos y reportes"
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(event) => field.handleChange(event.target.value)}
              />
            </div>
          )}
        </form.Field>
        <form.Field name="address">
          {(field) => (
            <div className="flex flex-col gap-2">
              <Label htmlFor={field.name}>Dirección (opcional)</Label>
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
      </CardContent>
      <CardFooter className="justify-between px-0">
        <Button type="button" variant="ghost" onClick={onBack}>
          Atrás
        </Button>
        <Button type="submit">Continuar</Button>
      </CardFooter>
    </form>
  )
}
