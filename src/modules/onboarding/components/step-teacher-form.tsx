import { useForm } from "@tanstack/react-form"
import { UserIcon } from "lucide-react"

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

import type { TeacherInput } from "../lib/types"
import { optionalEmail, requiredText } from "../lib/validation"

interface StepTeacherFormProps {
  value: TeacherInput
  onSubmit: (value: TeacherInput) => void
}

export function StepTeacherForm({ value, onSubmit }: StepTeacherFormProps) {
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
          <UserIcon className="size-5 text-primary" />
          Hola, docente
        </CardTitle>
        <CardDescription>
          Cuéntanos quién eres. Esta información aparecerá en tus documentos y reportes.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4 px-0">
        <form.Field
          name="name"
          validators={{
            onChange: ({ value }) => requiredText(value, "Ingresa tu nombre"),
          }}
        >
          {(field) => (
            <div className="flex flex-col gap-2">
              <Label htmlFor={field.name}>Tu nombre</Label>
              <Input
                id={field.name}
                name={field.name}
                placeholder="Ej. María González"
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
          name="email"
          validators={{
            onChange: ({ value }) => optionalEmail(value),
          }}
        >
          {(field) => (
            <div className="flex flex-col gap-2">
              <Label htmlFor={field.name}>Correo electrónico (opcional)</Label>
              <Input
                id={field.name}
                name={field.name}
                type="email"
                placeholder="para tu perfil y reportes"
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
      </CardContent>
      <CardFooter className="justify-end px-0">
        <Button type="submit">Continuar</Button>
      </CardFooter>
    </form>
  )
}
