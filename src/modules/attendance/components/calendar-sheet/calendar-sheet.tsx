import { useEffect, useMemo, useRef, useState } from "react"

import { cn } from "@/lib/utils"
import { formatStudentName } from "@/modules/students/lib/name"
import { foregroundFor } from "@/modules/subjects/lib/color"

import {
  countStatusForEnrollment,
  dateToIso,
  formatDayHeader,
  getDayInitial,
  isWeekend,
  matchStatusByInitial,
  recordKey,
} from "../../lib/calendar"
import type {
  AttendanceMonthRecords,
  AttendanceRosterRow,
  CalendarStatusOption,
} from "../../lib/types"
import { AttendanceCell } from "./attendance-cell"

interface CalendarSheetProps {
  days: Date[]
  weeks: Date[][]
  roster: AttendanceRosterRow[]
  statuses: CalendarStatusOption[]
  records: AttendanceMonthRecords
  /** Draft sin guardar: `${enrollmentId}|${date}` → statusId | null (borrar). */
  edits: Record<string, number | null>
  /** Límites del rango seleccionado: los días fuera quedan bloqueados. */
  disabledBefore?: Date | null
  disabledAfter?: Date | null
  /**
   * Cambia cuando cambian curso/mes visibles: la selección de celdas se
   * reinicia para no arrastrar un rectángulo viejo a otra planilla.
   */
  resetKey?: string
  onEditCell: (enrollmentId: number, date: string, statusId: number | null) => void
}

const cellBorder = "border-b border-r"

/** Selección tipo planilla: esquina ancla (inicio) y esquina móvil. */
interface CellPos {
  row: number
  col: number
}
interface CellSelection {
  anchor: CellPos
  end: CellPos
}
interface CellRect {
  r0: number
  r1: number
  c0: number
  c1: number
}

function selectionRect(selection: CellSelection): CellRect {
  return {
    r0: Math.min(selection.anchor.row, selection.end.row),
    r1: Math.max(selection.anchor.row, selection.end.row),
    c0: Math.min(selection.anchor.col, selection.end.col),
    c1: Math.max(selection.anchor.col, selection.end.col),
  }
}

function statusStyle(color: string | null): React.CSSProperties | undefined {
  if (!color) return undefined
  return { backgroundColor: color, color: foregroundFor(color) }
}

export function CalendarSheet({
  days,
  weeks,
  roster,
  statuses,
  records,
  edits,
  disabledBefore,
  disabledAfter,
  resetKey,
  onEditCell,
}: CalendarSheetProps) {
  const tableRef = useRef<HTMLTableElement>(null)
  const draggingRef = useRef(false)

  // Selección estilo spreadsheet (rectángulo ancla→fin).
  const [selection, setSelection] = useState<CellSelection | null>(null)

  // Nuevo curso/mes → la selección anterior ya no aplica (ajuste en render,
  // sin efecto: React descarta el re-render intermedio).
  const [prevResetKey, setPrevResetKey] = useState(resetKey)
  if (prevResetKey !== resetKey) {
    setPrevResetKey(resetKey)
    setSelection(null)
  }

  // Fin de drag aunque el mouse suelte fuera de la tabla.
  useEffect(() => {
    function stopDrag() {
      draggingRef.current = false
    }
    window.addEventListener("mouseup", stopDrag)
    return () => window.removeEventListener("mouseup", stopDrag)
  }, [])

  const effective = useMemo<Record<string, number | null | undefined>>(
    () => ({ ...records, ...edits }),
    [records, edits]
  )

  function isDayDisabled(day: Date): boolean {
    if (disabledBefore && day.getTime() < disabledBefore.getTime()) return true
    if (disabledAfter && day.getTime() > disabledAfter.getTime()) return true
    return false
  }

  const isColEnabled = (col: number): boolean => {
    const day = days[col]
    return day !== undefined && !isDayDisabled(day)
  }

  // Los totales solo cuentan días habilitados (dentro del rango).
  const countableDays = days.filter((day) => !isDayDisabled(day))

  const activeRect = selection ? selectionRect(selection) : null

  function isCellSelected(row: number, col: number): boolean {
    if (!activeRect) return false
    return (
      row >= activeRect.r0 && row <= activeRect.r1 && col >= activeRect.c0 && col <= activeRect.c1
    )
  }

  function focusCell(row: number, col: number): boolean {
    const input = tableRef.current?.querySelector<HTMLInputElement>(
      `input[data-row="${row}"][data-col="${col}"]`
    )
    if (!input) return false
    input.focus()
    input.select()
    return true
  }

  /** Primera/última columna habilitada (para Ctrl+A). */
  function enabledColBounds(): [number, number] | null {
    let first = -1
    let last = -1
    for (let index = 0; index < days.length; index += 1) {
      if (isColEnabled(index)) {
        if (first === -1) first = index
        last = index
      }
    }
    return first === -1 ? null : [first, last]
  }

  /** Columna habilitada adyacente en una dirección (salta días fuera de rango). */
  function stepCol(from: number, direction: 1 | -1): number | null {
    let col = from + direction
    while (col >= 0 && col < days.length) {
      if (isColEnabled(col)) return col
      col += direction
    }
    return null
  }

  function applyToRect(rect: CellRect, statusId: number | null) {
    for (let row = rect.r0; row <= rect.r1; row += 1) {
      const student = roster[row]
      if (!student) continue
      for (let col = rect.c0; col <= rect.c1; col += 1) {
        const day = days[col]
        if (!day || !isColEnabled(col)) continue
        onEditCell(student.enrollmentId, dateToIso(day), statusId)
      }
    }
  }

  function handleCellMouseDown(event: React.MouseEvent, row: number, col: number) {
    if (!isColEnabled(col)) return
    const cell = tableRef.current?.querySelector<HTMLInputElement>(
      `input[data-row="${row}"][data-col="${col}"]`
    )
    // Re-presionar la celda ya enfocada: cancelar el default evita que el
    // navegador intente mover su texto seleccionado (drag nativo) y rompa
    // nuestra selección por arrastre.
    if (cell && document.activeElement === cell) {
      event.preventDefault()
      cell.select()
    }
    if (event.shiftKey) {
      setSelection((prev) => ({ anchor: prev?.anchor ?? { row, col }, end: { row, col } }))
      return
    }
    draggingRef.current = true
    setSelection({ anchor: { row, col }, end: { row, col } })
  }

  function handleCellMouseEnter(row: number, col: number) {
    if (!draggingRef.current || !isColEnabled(col)) return
    setSelection((prev) => (prev ? { ...prev, end: { row, col } } : prev))
  }

  /** Click en el encabezado del día: selecciona toda la columna y mueve el
   * foco a su primera celda para que escribir una letra aplique de inmediato
   * (si no, el foco queda en el botón del encabezado y el teclado no llega). */
  function selectColumn(col: number) {
    if (roster.length === 0) return
    setSelection({ anchor: { row: 0, col }, end: { row: roster.length - 1, col } })
    focusCell(0, col)
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLTableElement>) {
    const target = event.target as HTMLElement
    if (!target.matches("input")) return
    const row = Number(target.getAttribute("data-row"))
    const col = Number(target.getAttribute("data-col"))
    if (!Number.isInteger(row) || !Number.isInteger(col)) return

    const key = event.key

    // Ctrl/Cmd+A: seleccionar toda la planilla (solo columnas habilitadas).
    if ((event.ctrlKey || event.metaKey) && key.toLowerCase() === "a") {
      const bounds = enabledColBounds()
      if (bounds) {
        event.preventDefault()
        setSelection({
          anchor: { row: 0, col: bounds[0] },
          end: { row: roster.length - 1, col: bounds[1] },
        })
      }
      return
    }

    // Escape: colapsar la selección a la celda activa.
    if (key === "Escape") {
      setSelection({ anchor: { row, col }, end: { row, col } })
      return
    }

    const rect: CellRect = activeRect ?? { r0: row, r1: row, c0: col, c1: col }
    const cellCount = (rect.r1 - rect.r0 + 1) * (rect.c1 - rect.c0 + 1)

    // Supr/Bksp con varias celdas: borra todas las seleccionadas.
    if (key === "Delete" || key === "Backspace") {
      if (cellCount > 1) {
        event.preventDefault()
        applyToRect(rect, null)
      }
      return
    }

    // Letra de estado con varias celdas: aplica a toda la selección.
    const modifier = event.ctrlKey || event.metaKey || event.altKey
    if (!modifier && key.length === 1 && cellCount > 1) {
      const match = matchStatusByInitial(key.toUpperCase(), statuses)
      event.preventDefault()
      if (match) applyToRect(rect, match.id)
      return
    }

    // Flechas / Tab: mover o extender la selección.
    const deltas: Record<string, [number, number]> = {
      ArrowRight: [0, 1],
      ArrowLeft: [0, -1],
      ArrowDown: [1, 0],
      ArrowUp: [-1, 0],
      Tab: event.shiftKey ? [0, -1] : [0, 1],
    }
    const delta = deltas[key]
    if (!delta) return
    event.preventDefault()

    const [dRow, dCol] = delta
    let nextRow = row
    let nextCol = col
    if (dCol !== 0) {
      nextCol = stepCol(col, dCol as 1 | -1) ?? col
    } else {
      nextRow = Math.min(Math.max(row + dRow, 0), roster.length - 1)
    }
    if (nextRow === row && nextCol === col) return

    if (event.shiftKey && selection) {
      setSelection({ anchor: selection.anchor, end: { row: nextRow, col: nextCol } })
    } else {
      setSelection({ anchor: { row: nextRow, col: nextCol }, end: { row: nextRow, col: nextCol } })
      focusCell(nextRow, nextCol)
    }
  }

  return (
    <div className="relative w-full overflow-x-auto rounded-xl border">
      {/* Delegación de teclado: el foco vive en los inputs (interactivos) y el
          evento burbujea hasta la tabla, que mueve/extiende la selección. */}
      {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions */}
      <table
        ref={tableRef}
        onKeyDown={handleKeyDown}
        className="w-full min-w-max border-collapse text-sm"
      >
        <thead className="sticky top-0 z-30 bg-background">
          <tr>
            <th
              colSpan={2}
              rowSpan={2}
              className={cn("sticky left-0 z-40 bg-background", cellBorder)}
              aria-hidden="true"
            />
            {weeks.map((week, index) => (
              <th
                key={`week-${index}`}
                colSpan={week.length}
                className="border-r bg-primary px-2 py-1 text-center text-[11px] font-semibold tracking-wide text-primary-foreground"
                title={`Semana ${index + 1}`}
              >
                {index + 1}
              </th>
            ))}
            <th
              colSpan={Math.max(statuses.length, 1)}
              className="bg-primary px-2 py-1 text-center text-[11px] font-semibold tracking-wide text-primary-foreground"
            >
              MOTIVO
            </th>
          </tr>
          <tr>
            {days.map((day, dayIndex) => {
              const disabledDay = isDayDisabled(day)
              return (
                <th key={dateToIso(day)} aria-label={formatDayHeader(day)} className="h-28 w-8 p-0">
                  <button
                    type="button"
                    disabled={disabledDay}
                    onClick={() => selectColumn(dayIndex)}
                    title={
                      disabledDay
                        ? undefined
                        : `Seleccionar todos los registros del ${formatDayHeader(day)}`
                    }
                    className={cn(
                      "flex h-full w-full items-end justify-center pb-1.5",
                      isWeekend(day) && "bg-muted/40",
                      disabledDay && "bg-muted/60",
                      !disabledDay && "cursor-pointer hover:bg-accent/60"
                    )}
                  >
                    <span
                      className={cn(
                        "rotate-180 text-[10px] font-medium whitespace-nowrap [writing-mode:vertical-rl]",
                        disabledDay ? "text-muted-foreground/40" : "text-muted-foreground"
                      )}
                    >
                      {formatDayHeader(day)}
                    </span>
                  </button>
                </th>
              )
            })}
            {statuses.map((status) => (
              <th
                key={status.id}
                aria-label={status.name}
                className="h-28 w-9 p-0"
                style={statusStyle(status.color)}
              >
                <div className="flex h-full items-end justify-center pb-1.5">
                  <span className="rotate-180 text-[10px] font-bold whitespace-nowrap uppercase [writing-mode:vertical-rl]">
                    {status.name}
                  </span>
                </div>
              </th>
            ))}
          </tr>
          <tr>
            <th
              className={cn(
                "sticky left-0 z-40 w-10 bg-background text-center text-[10px] font-semibold text-muted-foreground",
                cellBorder
              )}
            >
              Nº
            </th>
            <th
              className={cn(
                "sticky left-10 z-40 w-64 bg-background px-2 text-left text-[10px] font-semibold tracking-wide text-muted-foreground uppercase",
                cellBorder
              )}
            >
              Apellidos y nombres
            </th>
            {days.map((day, dayIndex) => (
              <th key={dateToIso(day)} className={cn("p-0", cellBorder)}>
                <button
                  type="button"
                  disabled={isDayDisabled(day)}
                  onClick={() => selectColumn(dayIndex)}
                  aria-label={`Seleccionar todos los registros del ${formatDayHeader(day)}`}
                  className={cn(
                    "flex w-full justify-center py-1",
                    !isDayDisabled(day) && "cursor-pointer"
                  )}
                >
                  <span
                    className={cn(
                      "inline-flex h-4.5 min-w-6 items-center justify-center rounded-sm px-1 text-[10px] font-bold transition-colors",
                      isWeekend(day) || isDayDisabled(day)
                        ? "bg-muted text-muted-foreground"
                        : "bg-primary/15 text-primary hover:bg-primary/25"
                    )}
                  >
                    {getDayInitial(day)}
                  </span>
                </button>
              </th>
            ))}
            {statuses.map((status) => (
              <th key={status.id} className={cn("py-1", cellBorder)}>
                <span
                  className="inline-flex h-4.5 min-w-6 items-center justify-center rounded-sm px-1 text-[10px] font-bold"
                  style={statusStyle(status.color)}
                >
                  {status.shortName}
                </span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {roster.map((student, index) => (
            <tr key={student.enrollmentId}>
              <td
                className={cn(
                  "sticky left-0 z-20 bg-background text-center text-xs text-muted-foreground",
                  cellBorder
                )}
              >
                {index + 1}
              </td>
              <td
                className={cn(
                  "sticky left-10 z-20 w-64 bg-background px-2 py-1.5 text-xs font-medium whitespace-nowrap",
                  cellBorder
                )}
              >
                {formatStudentName(student)}
              </td>
              {days.map((day, dayIndex) => {
                const iso = dateToIso(day)
                const disabledDay = isDayDisabled(day)
                return (
                  // Patrón de la guía de cell-selection: mousedown/mouseenter
                  // en el td inician y extienden la selección por arrastre.
                  // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
                  <td
                    key={iso}
                    className={cn(
                      "w-8 p-0",
                      cellBorder,
                      (isWeekend(day) || disabledDay) && "bg-muted/40"
                    )}
                    // Sin esto, arrastrar desde una celda con valor inicia el
                    // drag nativo del texto seleccionado (cursor 🚫, se pierden
                    // mouseenter/mouseup y la selección queda rota).
                    onDragStart={(event) => event.preventDefault()}
                    onMouseDown={(event) => handleCellMouseDown(event, index, dayIndex)}
                    onMouseEnter={() => handleCellMouseEnter(index, dayIndex)}
                  >
                    {disabledDay ? (
                      <div className="h-7 w-full" aria-hidden="true" />
                    ) : (
                      <AttendanceCell
                        value={effective[recordKey(student.enrollmentId, iso)]}
                        statuses={statuses}
                        onEdit={(statusId) => onEditCell(student.enrollmentId, iso, statusId)}
                        muted={isWeekend(day)}
                        selected={isCellSelected(index, dayIndex)}
                        data-row={index}
                        data-col={dayIndex}
                      />
                    )}
                  </td>
                )
              })}
              {statuses.map((status) => {
                const count = countStatusForEnrollment(
                  student.enrollmentId,
                  countableDays,
                  effective,
                  status.id
                )
                return (
                  <td
                    key={status.id}
                    className={cn("w-9 text-center text-xs font-semibold", cellBorder)}
                  >
                    {count > 0 ? count : ""}
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
