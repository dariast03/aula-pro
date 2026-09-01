import { useForm } from "@tanstack/react-form"
import { Building2Icon, LoaderCircleIcon } from "lucide-react"
import { useState } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Skeleton } from "@/components/ui/skeleton"
import { formatDbError } from "@/lib/db/errors"

import { InstitutionLogoUpload } from "../components/institution-logo-upload"
import { useInstitutionSettings } from "../hooks/use-institution-settings"
import { useSaveInstitutionSettings } from "../hooks/use-save-institution-settings"
import type { InstitutionSettings } from "../lib/types"

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result as string)
    reader.onerror = () => reject(reader.error ?? new Error("No se pudo leer la imagen"))
    reader.readAsDataURL(file)
  })
}

function InstitutionSettingsForm({
  settings,
  busy,
  onSubmit,
}: {
  settings: InstitutionSettings
  busy: boolean
  onSubmit: (input: {
    name: string
    legalName: string
    directorName: string
    address: string
    logoUrl: string | null
  }) => Promise<void>
}) {
  const [logoFile, setLogoFile] = useState<File | null>(null)

  const form = useForm({
    defaultValues: {
      name: settings.name,
      legalName: settings.legalName ?? "",
      directorName: settings.directorName ?? "",
      address: settings.address ?? "",
    },
    onSubmit: async ({ value }) => {
      const logoUrl = logoFile ? await fileToDataUrl(logoFile) : settings.logoUrl
      await onSubmit({ ...value, logoUrl })
    },
  })

  return (
    <form
      className="flex flex-col gap-5"
      onSubmit={(event) => {
        event.preventDefault()
        event.stopPropagation()
        void form.handleSubmit()
      }}
    >
      <InstitutionLogoUpload
        defaultLogo={settings.logoUrl}
        onFileChange={setLogoFile}
        disabled={busy}
      />

      <form.Field
        name="name"
        validators={{
          onChange: ({ value }) =>
            value.trim().length === 0 ? "Ingresa el nombre de la institución" : undefined,
        }}
      >
        {(field) => (
          <div className="flex flex-col gap-2">
            <Label htmlFor={field.name}>Nombre de la institución</Label>
            <Input
              id={field.name}
              name={field.name}
              placeholder="Ej. Unidad Educativa San José"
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
            <Label htmlFor={field.name}>Nombre legal (opcional)</Label>
            <Input
              id={field.name}
              name={field.name}
              placeholder="Razón social o nombre oficial"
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
            <Label htmlFor={field.name}>Director/a (opcional)</Label>
            <Input
              id={field.name}
              name={field.name}
              placeholder="Ej. Lic. María González"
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
              placeholder="Ej. Av. Educación 123"
              value={field.state.value}
              onBlur={field.handleBlur}
              onChange={(event) => field.handleChange(event.target.value)}
            />
          </div>
        )}
      </form.Field>

      <div className="flex justify-end">
        <Button type="submit" disabled={busy}>
          {busy ? <LoaderCircleIcon className="animate-spin" /> : null}
          {busy ? "Guardando…" : "Guardar cambios"}
        </Button>
      </div>
    </form>
  )
}

export function InstitutionSettingsPage() {
  const settingsQuery = useInstitutionSettings()
  const saveMutation = useSaveInstitutionSettings()

  async function handleSubmit(input: {
    name: string
    legalName: string
    directorName: string
    address: string
    logoUrl: string | null
  }) {
    try {
      await saveMutation.mutateAsync(input)
      toast.success("Institución actualizada")
    } catch (error) {
      toast.error(formatDbError(error))
    }
  }

  return (
    <div className="flex flex-1 flex-col gap-6 p-6">
      <div>
        <h1 className="text-2xl font-bold">Institución</h1>
        <p className="text-muted-foreground">
          El nombre y el logo se muestran en el encabezado de tus reportes.
        </p>
      </div>

      <Card className="max-w-2xl">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Building2Icon className="size-4 text-primary" />
            Datos de la institución
          </CardTitle>
          <CardDescription>
            Nombre del colegio, logo y demás información que aparece en los reportes de
            calificaciones y asistencia.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {settingsQuery.isPending ? (
            <div className="flex flex-col gap-4">
              <Skeleton className="size-28 self-center rounded-xl" />
              <Skeleton className="h-9 w-full rounded-md" />
              <Skeleton className="h-9 w-full rounded-md" />
            </div>
          ) : settingsQuery.isError ? (
            <p className="text-sm text-destructive">{formatDbError(settingsQuery.error)}</p>
          ) : (
            <InstitutionSettingsForm
              settings={settingsQuery.data}
              busy={saveMutation.isPending}
              onSubmit={handleSubmit}
            />
          )}
        </CardContent>
      </Card>
    </div>
  )
}
