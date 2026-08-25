import { useMemo } from "react"

import { cn } from "@/lib/utils"
import { formatStudentName } from "@/modules/students/lib/name"
import { foregroundFor } from "@/modules/subjects/lib/color"

import {
  countStatusForEnrollment,
  dateToIso,
  formatDayHeader,
  getDayInitial,
  isWeekend,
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
  onEditCell: (enrollmentId: number, date: string, statusId: number | null) => void
}

const cellBorder = "border-b border-r"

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
  onEditCell,
}: CalendarSheetProps) {
  const effective = useMemo<Record<string, number | null | undefined>>(
    () => ({ ...records, ...edits }),
    [records, edits]
  )

  function isDayDisabled(day: Date): boolean {
    if (disabledBefore && day.getTime() < disabledBefore.getTime()) return true
    if (disabledAfter && day.getTime() > disabledAfter.getTime()) return true
    return false
  }

  // Los totales solo cuentan días habilitados (dentro del rango).
  const countableDays = days.filter((day) => !isDayDisabled(day))

  return (
    <div className="relative w-full overflow-x-auto rounded-xl border">
      <table className="w-full min-w-max border-collapse text-sm">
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
            {days.map((day) => {
              const disabledDay = isDayDisabled(day)
              return (
                <th key={dateToIso(day)} aria-label={formatDayHeader(day)} className="h-28 w-8 p-0">
                  <div
                    className={cn(
                      "flex h-full items-end justify-center pb-1.5",
                      isWeekend(day) && "bg-muted/40",
                      disabledDay && "bg-muted/60"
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
                  </div>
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
            {days.map((day) => (
              <th key={dateToIso(day)} className={cn("py-1", cellBorder)}>
                <span
                  className={cn(
                    "inline-flex h-4.5 min-w-6 items-center justify-center rounded-sm px-1 text-[10px] font-bold",
                    isWeekend(day) || isDayDisabled(day)
                      ? "bg-muted text-muted-foreground"
                      : "bg-primary/15 text-primary"
                  )}
                >
                  {getDayInitial(day)}
                </span>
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
              {days.map((day) => {
                const iso = dateToIso(day)
                const disabledDay = isDayDisabled(day)
                return (
                  <td
                    key={iso}
                    className={cn(
                      "w-8 p-0",
                      cellBorder,
                      (isWeekend(day) || disabledDay) && "bg-muted/40"
                    )}
                  >
                    {disabledDay ? (
                      <div className="h-7 w-full" aria-hidden="true" />
                    ) : (
                      <AttendanceCell
                        value={effective[recordKey(student.enrollmentId, iso)]}
                        statuses={statuses}
                        onEdit={(statusId) => onEditCell(student.enrollmentId, iso, statusId)}
                        muted={isWeekend(day)}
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
