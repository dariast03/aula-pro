import { useForm } from "@tanstack/react-form"
import { CalendarRangeIcon, PlusIcon, Trash2Icon } from "lucide-react"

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

import {
  buildTemplatePeriods,
  PERIOD_TEMPLATES,
  type PeriodTemplateId,
} from "../lib/period-templates"
import type { PeriodInput } from "../lib/types"
import { validatePeriods } from "../lib/validation"

interface StepPeriodFormValue {
  templateId: PeriodTemplateId
  year: number
  periods: PeriodInput[]
}

interface StepPeriodFormProps {
  value: StepPeriodFormValue
  busy?: boolean
  onBack: () => void
  onSubmit: (periods: PeriodInput[]) => void
}

export function StepPeriodForm({ value, busy = false, onBack, onSubmit }: StepPeriodFormProps) {
  const form = useForm({
    defaultValues: value,
    onSubmit: ({ value: nextValue }) => onSubmit(nextValue.periods),
  })

  function selectTemplate(templateId: PeriodTemplateId) {
    form.setFieldValue("templateId", templateId)
    form.setFieldValue("periods", buildTemplatePeriods(templateId, form.state.values.year))
  }

  function changeYear(rawYear: string) {
    const parsed = Number(rawYear)
    const year = Number.isInteger(parsed) && parsed > 1900 ? parsed : new Date().getFullYear()
    form.setFieldValue("year", year)
    form.setFieldValue("periods", buildTemplatePeriods(form.state.values.templateId, year))
  }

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
          <CalendarRangeIcon className="size-5 text-primary" />
          Tu período actual
        </CardTitle>
        <CardDescription>
          Elige cómo se dividen tus ciclos de trabajo. Puedes ajustar nombres y fechas antes de
          continuar.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4 px-0">
        <div className="flex flex-col gap-2">
          <Label>Plantilla</Label>
          <div className="flex gap-2">
            {PERIOD_TEMPLATES.map((template) => (
              <Button
                key={template.id}
                type="button"
                size="sm"
                variant={form.state.values.templateId === template.id ? "default" : "outline"}
                onClick={() => selectTemplate(template.id)}
              >
                {template.label}
              </Button>
            ))}
          </div>
        </div>
        <form.Field name="year">
          {(field) => (
            <div className="flex w-32 flex-col gap-2">
              <Label htmlFor={field.name}>Año</Label>
              <Input
                id={field.name}
                name={field.name}
                type="number"
                min={1900}
                max={2200}
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(event) => changeYear(event.target.value)}
              />
            </div>
          )}
        </form.Field>
        <form.Field
          name="periods"
          mode="array"
          validators={{
            onChange: ({ value: periods }) => validatePeriods(periods),
          }}
        >
          {(field) => (
            <div className="flex flex-col gap-2">
              <Label>Períodos</Label>
              <div className="flex flex-col gap-2">
                {field.state.value.map((_, index) => (
                  <div key={index} className="flex items-end gap-2">
                    <form.Field name={`periods[${index}].name`}>
                      {(subField) => (
                        <div className="flex flex-1 flex-col gap-1.5">
                          <Label htmlFor={subField.name} className="text-xs text-muted-foreground">
                            Nombre
                          </Label>
                          <Input
                            id={subField.name}
                            name={subField.name}
                            value={subField.state.value}
                            onBlur={subField.handleBlur}
                            onChange={(event) => subField.handleChange(event.target.value)}
                          />
                        </div>
                      )}
                    </form.Field>
                    <form.Field name={`periods[${index}].startDate`}>
                      {(subField) => (
                        <div className="flex flex-col gap-1.5">
                          <Label htmlFor={subField.name} className="text-xs text-muted-foreground">
                            Inicio
                          </Label>
                          <Input
                            id={subField.name}
                            name={subField.name}
                            type="date"
                            value={subField.state.value}
                            onBlur={subField.handleBlur}
                            onChange={(event) => subField.handleChange(event.target.value)}
                          />
                        </div>
                      )}
                    </form.Field>
                    <form.Field name={`periods[${index}].endDate`}>
                      {(subField) => (
                        <div className="flex flex-col gap-1.5">
                          <Label htmlFor={subField.name} className="text-xs text-muted-foreground">
                            Fin
                          </Label>
                          <Input
                            id={subField.name}
                            name={subField.name}
                            type="date"
                            value={subField.state.value}
                            onBlur={subField.handleBlur}
                            onChange={(event) => subField.handleChange(event.target.value)}
                          />
                        </div>
                      )}
                    </form.Field>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label={`Eliminar período ${index + 1}`}
                      disabled={field.state.value.length === 1 || busy}
                      onClick={() => field.removeValue(index)}
                    >
                      <Trash2Icon />
                    </Button>
                  </div>
                ))}
              </div>
              {field.state.meta.errors.length > 0 ? (
                <p className="text-sm text-destructive">{field.state.meta.errors[0]}</p>
              ) : null}
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="self-start"
                disabled={busy}
                onClick={() =>
                  field.pushValue({
                    name: `PERÍODO ${field.state.value.length + 1}`,
                    startDate: "",
                    endDate: "",
                  })
                }
              >
                <PlusIcon />
                Agregar período
              </Button>
            </div>
          )}
        </form.Field>
      </CardContent>
      <CardFooter className="justify-between px-0">
        <Button type="button" variant="ghost" onClick={onBack} disabled={busy}>
          Atrás
        </Button>
        <Button type="submit" disabled={busy}>
          {busy ? "Configurando…" : "Finalizar configuración"}
        </Button>
      </CardFooter>
    </form>
  )
}

export type { StepPeriodFormValue }
