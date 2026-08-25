import { formatStudentName } from "@/modules/students/lib/name"

import {
  countStatusForEnrollment,
  dateToIso,
  formatMonthLabel,
  getDayInitial,
  getVisibleMonthDays,
  groupDaysIntoWeeks,
  monthBoundsIso,
  recordKey,
  type MonthOption,
} from "../calendar"
import type { AttendanceMonthRecords, AttendanceRosterRow, CalendarStatusOption } from "../types"
import type { ExportPageSizeId } from "./page-sizes"
import type {
  AttendanceExportHeader,
  AttendanceExportModel,
  AttendanceSheetModel,
  AttendanceSheetRow,
} from "./types"

export interface BuildSheetsInput {
  months: MonthOption[]
  roster: AttendanceRosterRow[]
  /** Registros de todo el rango exportado (`enrollmentId|date` → statusId). */
  records: AttendanceMonthRecords
  statuses: CalendarStatusOption[]
  includeWeekends: boolean
  blankValues: boolean
  /** Filas vacías extra al final de cada sheet (para anotar a mano). */
  blankRows: number
  courseName: string
  periodName: string | null
  pageSize: ExportPageSizeId
  header: AttendanceExportHeader
}

/**
 * Construye el modelo de exportación: un "sheet" por mes, con marcas y
 * recuentos ya resueltos. Agnóstico del formato de salida (pdf, xlsx, …).
 */
export function buildAttendanceExportModel(input: BuildSheetsInput): AttendanceExportModel {
  return {
    courseName: input.courseName,
    periodName: input.periodName,
    blankValues: input.blankValues,
    pageSize: input.pageSize,
    header: input.header,
    sheets: input.months.map((month) => buildSheet(month, input)),
  }
}

function buildSheet(month: MonthOption, input: BuildSheetsInput): AttendanceSheetModel {
  const days = getVisibleMonthDays(month.year, month.month, input.includeWeekends)
  const weeks = groupDaysIntoWeeks(days)
  const { from, to } = monthBoundsIso(month)
  const monthRecords = filterRecordsInRange(input.records, from, to)

  const roster: AttendanceSheetRow[] = input.roster.map((student) => ({
    enrollmentId: student.enrollmentId,
    fullName: formatStudentName(student),
    marks: days.map((day) => {
      if (input.blankValues) return null
      return monthRecords[recordKey(student.enrollmentId, dateToIso(day))] ?? null
    }),
    totals: input.blankValues
      ? input.statuses.map(() => 0)
      : input.statuses.map((status) =>
          countStatusForEnrollment(student.enrollmentId, days, monthRecords, status.id)
        ),
  }))

  // Filas en blanco al final (ids negativos: nunca colisionan con matrículas).
  const blankRows = Math.max(0, Math.floor(input.blankRows))
  for (let index = 0; index < blankRows; index += 1) {
    roster.push({
      enrollmentId: -(index + 1),
      fullName: "",
      marks: days.map(() => null),
      totals: input.statuses.map(() => 0),
    })
  }

  return {
    month,
    title: formatMonthLabel(month),
    days,
    dayInitials: days.map(getDayInitial),
    weekSpans: weeks.map((week) => week.length),
    roster,
    statuses: input.statuses,
  }
}

function filterRecordsInRange(
  records: AttendanceMonthRecords,
  fromIso: string,
  toIso: string
): AttendanceMonthRecords {
  const result: AttendanceMonthRecords = {}
  for (const [key, statusId] of Object.entries(records)) {
    const date = key.slice(key.indexOf("|") + 1)
    if (date >= fromIso && date <= toIso) result[key] = statusId
  }
  return result
}
