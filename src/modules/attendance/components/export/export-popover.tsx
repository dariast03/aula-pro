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
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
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
  const [blankRowsInput, setBlankRowsInput] = useState("0")
  const [pageSize, setPageSize] = useState<ExportPageSizeId>(DEFAULT_PAGE_SIZE)

  const customReady = scope !== "custom" || customMonths.length > 0
  const canExport = !exporting && customReady

  function handleExport() {
    setOpen(false)
    const raw = blankRowsInput.trim() === "" ? 0 : Number(blankRowsInput)
    const blankRows = Number.isFinite(raw) ? Math.min(50, Math.max(0, Math.floor(raw))) : 0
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
          <FieldGroup className="gap-4">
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
              <FieldLabel htmlFor="export-scope">Páginas</FieldLabel>
              <FieldDescription>Qué meses incluir en el documento.</FieldDescription>
              <Select
                value={scope}
                onValueChange={(value) => {
                  if (value) setScope(value as ExportScope)
                }}
              >
                <SelectTrigger id="export-scope" className="w-full">
                  <SelectValue>
                    {(value: string | null) =>
                      SCOPES.find((option) => option.value === value)?.title ?? "Todas"
                    }
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {SCOPES.map((option) => (
                    <SelectItem
                      key={option.value}
                      value={option.value}
                      className="items-start py-2.5 [&>span]:items-start"
                    >
                      <span className="flex flex-col items-start gap-0.5 text-left">
                        <span className="text-sm leading-none font-medium">{option.title}</span>
                        <span className="text-xs leading-none font-normal text-muted-foreground">
                          {option.description}
                        </span>
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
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
                value={blankRowsInput}
                onChange={(event) => setBlankRowsInput(event.target.value)}
                onBlur={() => {
                  if (blankRowsInput.trim() === "") {
                    setBlankRowsInput("0")
                    return
                  }
                  const parsed = Number(blankRowsInput)
                  if (!Number.isFinite(parsed)) {
                    setBlankRowsInput("0")
                    return
                  }
                  const clamped = Math.min(50, Math.max(0, Math.floor(parsed)))
                  setBlankRowsInput(String(clamped))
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

        <FieldSeparator />

        <Button onClick={handleExport} disabled={!canExport} className="w-full">
          {exporting ? <LoaderCircleIcon className="animate-spin" /> : <DownloadIcon />}
          {exporting ? "Exportando…" : "Exportar"}
        </Button>
      </PopoverContent>
    </Popover>
  )
}
