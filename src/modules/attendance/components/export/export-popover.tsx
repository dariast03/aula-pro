import { LoaderCircleIcon, DownloadIcon } from "lucide-react"
import { useState } from "react"

import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSeparator,
  FieldSet,
  FieldTitle,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"

import { formatMonthLabel, monthKey, type MonthOption } from "../../lib/calendar"
import {
  DEFAULT_PAGE_SIZE,
  PAGE_SIZE_OPTIONS,
  type ExportPageSizeId,
} from "../../lib/export/page-sizes"
import { EXPORT_FORMAT_OPTIONS } from "../../lib/export/registry"
import type { ExportFormat, ExportScope } from "../../lib/export/types"

export interface ExportPopoverOptions {
  format: ExportFormat
  scope: ExportScope
  customMonths: MonthOption[]
  blankValues: boolean
  blankRows: number
  pageSize: ExportPageSizeId
}

interface ExportPopoverProps {
  /** Meses disponibles (los del período seleccionado). */
  monthsInPeriod: MonthOption[]
  exporting: boolean
  disabled?: boolean
  onExport: (options: ExportPopoverOptions) => void
}

const SCOPES: Array<{ value: ExportScope; title: string; description: string }> = [
  {
    value: "all",
    title: "Todas",
    description: "Todos los meses del período seleccionado",
  },
  {
    value: "current",
    title: "Esta página",
    description: "El mes que estás viendo",
  },
  {
    value: "custom",
    title: "Personalizado",
    description: "Elige los meses",
  },
]

export function ExportPopover({
  monthsInPeriod,
  exporting,
  disabled = false,
  onExport,
}: ExportPopoverProps) {
  const [open, setOpen] = useState(false)
  const [format, setFormat] = useState<ExportFormat>("pdf")
  const [scope, setScope] = useState<ExportScope>("all")
  const [customMonths, setCustomMonths] = useState<MonthOption[]>([])
  const [blankValues, setBlankValues] = useState(false)
  const [blankRows, setBlankRows] = useState(0)
  const [pageSize, setPageSize] = useState<ExportPageSizeId>(DEFAULT_PAGE_SIZE)

  const customReady = scope !== "custom" || customMonths.length > 0
  const canExport = !exporting && customReady

  function handleExport() {
    setOpen(false)
    onExport({ format, scope, customMonths, blankValues, blankRows, pageSize })
  }

  function toggleCustomMonth(option: MonthOption, checked: boolean) {
    setCustomMonths((current) =>
      checked
        ? [...current, option]
        : current.filter((month) => monthKey(month) !== monthKey(option))
    )
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={<Button variant="outline" disabled={disabled} aria-label="Exportar" />}
      >
        <DownloadIcon />
        Exportar
      </PopoverTrigger>
      <PopoverContent className="w-84" align="end">
        <FieldSet>
          <FieldLegend>Exportar asistencia</FieldLegend>
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="export-format">Tipo de archivo</FieldLabel>
              <Select
                value={format}
                onValueChange={(value) => {
                  if (value) setFormat(value as ExportFormat)
                }}
              >
                <SelectTrigger id="export-format" className="w-full">
                  <SelectValue placeholder="PDF">
                    {(value: string | null) =>
                      EXPORT_FORMAT_OPTIONS.find((option) => option.format === value)?.label ??
                      "PDF"
                    }
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {EXPORT_FORMAT_OPTIONS.map((option) => (
                    <SelectItem
                      key={option.format}
                      value={option.format}
                      disabled={!option.available}
                    >
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>

            <Field>
              <FieldLabel htmlFor="export-page-size">Tamaño de hoja</FieldLabel>
              <Select
                value={pageSize}
                onValueChange={(value) => {
                  if (value) setPageSize(value as ExportPageSizeId)
                }}
              >
                <SelectTrigger id="export-page-size" className="w-full">
                  <SelectValue placeholder="Carta">
                    {(value: string | null) =>
                      PAGE_SIZE_OPTIONS.find((option) => option.id === value)?.label ?? "Carta"
                    }
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {PAGE_SIZE_OPTIONS.map((option) => (
                    <SelectItem key={option.id} value={option.id}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>

            <FieldSeparator />

            <Field>
              <FieldLabel>Páginas</FieldLabel>
              <FieldDescription>Qué meses incluir en el documento.</FieldDescription>
              <RadioGroup
                value={scope}
                onValueChange={(value) => {
                  if (typeof value === "string") setScope(value as ExportScope)
                }}
                className="gap-2"
              >
                {SCOPES.map((option) => (
                  <FieldLabel key={option.value} htmlFor={`export-scope-${option.value}`}>
                    <Field orientation="horizontal">
                      <RadioGroupItem
                        value={option.value}
                        id={`export-scope-${option.value}`}
                        className="mt-0.5"
                      />
                      <FieldContent>
                        <FieldTitle>{option.title}</FieldTitle>
                        <FieldDescription>{option.description}</FieldDescription>
                      </FieldContent>
                    </Field>
                  </FieldLabel>
                ))}
              </RadioGroup>
            </Field>

            {scope === "custom" ? (
              <Field>
                <FieldLabel>Meses</FieldLabel>
                {monthsInPeriod.length === 0 ? (
                  <FieldDescription>Sin meses disponibles.</FieldDescription>
                ) : (
                  <div className="flex flex-col gap-2 rounded-md border p-2.5">
                    {monthsInPeriod.map((month) => {
                      const key = monthKey(month)
                      const checked = customMonths.some((m) => monthKey(m) === key)
                      return (
                        <Field key={key} orientation="horizontal">
                          <Checkbox
                            id={`export-month-${key}`}
                            checked={checked}
                            onCheckedChange={(checked) =>
                              toggleCustomMonth(month, checked === true)
                            }
                          />
                          <FieldLabel htmlFor={`export-month-${key}`} className="font-normal">
                            {formatMonthLabel(month)}
                          </FieldLabel>
                        </Field>
                      )
                    })}
                  </div>
                )}
              </Field>
            ) : null}

            <Field>
              <FieldLabel htmlFor="export-blank-rows">Filas en blanco</FieldLabel>
              <Input
                id="export-blank-rows"
                type="number"
                min={0}
                max={50}
                step={1}
                value={blankRows}
                onChange={(event) => {
                  const parsed = Number(event.target.value)
                  setBlankRows(
                    Number.isFinite(parsed) ? Math.min(50, Math.max(0, Math.floor(parsed))) : 0
                  )
                }}
                className="h-8 w-20"
              />
              <FieldDescription>
                Filas vacías extra al final, para anotar estudiantes a mano.
              </FieldDescription>
            </Field>

            <Field orientation="horizontal">
              <Switch
                id="export-blank-values"
                checked={blankValues}
                aria-label="Imprimir sin valores"
                onCheckedChange={(checked) => setBlankValues(checked === true)}
              />
              <FieldContent>
                <FieldLabel htmlFor="export-blank-values">Imprimir sin valores</FieldLabel>
                <FieldDescription>Planilla vacía, sin marcas ni recuentos.</FieldDescription>
              </FieldContent>
            </Field>
          </FieldGroup>
        </FieldSet>

        <FieldSeparator className="my-4" />

        <Button onClick={handleExport} disabled={!canExport} className="w-full">
          {exporting ? <LoaderCircleIcon className="animate-spin" /> : <DownloadIcon />}
          {exporting ? "Exportando…" : "Exportar"}
        </Button>
      </PopoverContent>
    </Popover>
  )
}
