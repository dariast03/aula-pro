import { useState } from "react"

import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"

import { matchStatusByInitial } from "../../lib/calendar"
import type { CalendarStatusOption } from "../../lib/types"

interface AttendanceCellProps {
  /** statusId guardado (null/undefined = celda vacía). */
  value: number | null | undefined
  statuses: CalendarStatusOption[]
  onEdit: (statusId: number | null) => void
  muted?: boolean
  /** Dentro del rectángulo de selección activo. */
  selected?: boolean
  /** Posición en la matriz para navegación con teclado. */
  "data-row"?: number
  "data-col"?: number
}

/**
 * Celda estilo planilla: escribes la inicial del estado y queda la versión
 * corta oficial; un carácter inválido se descarta; vaciarla borra el registro.
 */
export function AttendanceCell({
  value,
  statuses,
  onEdit,
  muted = false,
  selected = false,
  "data-row": dataRow,
  "data-col": dataCol,
}: AttendanceCellProps) {
  const [draft, setDraft] = useState<string | null>(null)

  const current = statuses.find((status) => status.id === value)
  const display = draft ?? current?.shortName ?? ""

  function handleChange(raw: string) {
    const normalized = raw.trim().toUpperCase()
    if (normalized.length === 0) {
      setDraft("")
      onEdit(null)
      return
    }
    const match = matchStatusByInitial(normalized, statuses)
    if (!match) {
      setDraft("")
      return
    }
    setDraft(match.shortName)
    onEdit(match.id)
  }

  return (
    <Input
      value={display}
      onChange={(event) => handleChange(event.target.value)}
      onBlur={() => setDraft(null)}
      onFocus={(event) => event.target.select()}
      data-row={dataRow}
      data-col={dataCol}
      className={cn(
        "h-7 rounded-none border-none bg-transparent p-0 text-center text-xs font-semibold uppercase shadow-none",
        "focus-visible:ring-2 focus-visible:ring-ring/40 dark:bg-transparent",
        muted && "bg-transparent",
        selected && "bg-primary/10 ring-primary/40 ring-inset",
        display.length > 0 && current?.color && !draft ? "text-current" : "text-foreground"
      )}
      style={display.length > 0 && current?.color && !draft ? { color: current.color } : undefined}
    />
  )
}
