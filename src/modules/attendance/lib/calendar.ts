import {
  clamp,
  eachDayOfInterval,
  eachMonthOfInterval,
  endOfMonth,
  format,
  getMonth,
  getYear,
  isWeekend,
  parseISO,
  startOfWeek,
} from "date-fns"
import { es } from "date-fns/locale"

import type { CalendarStatusOption } from "./types"

/** Mes en escala humana: 1 = enero … 12 = diciembre. */
export interface MonthOption {
  year: number
  month: number
}

const DAY_INITIALS = ["D", "L", "M", "Mi", "J", "V", "S"] as const

export { isWeekend }

export function dateToIso(date: Date): string {
  return format(date, "yyyy-MM-dd")
}

export function isoToDate(iso: string): Date {
  return parseISO(iso)
}

export function todayIso(): string {
  return dateToIso(new Date())
}

/** Iniciales estilo planilla ("Mi" de miércoles no existe como token de format). */
export function getDayInitial(date: Date): string {
  return DAY_INITIALS[date.getDay()]
}

/** Todos los días del mes (1-12), opcionalmente sin fines de semana, en orden. */
export function getVisibleMonthDays(year: number, month: number, includeWeekends: boolean): Date[] {
  const first = new Date(year, month - 1, 1)
  const days = eachDayOfInterval({ start: first, end: endOfMonth(first) })
  return includeWeekends ? days : days.filter((day) => !isWeekend(day))
}

/** Agrupa días consecutivos en semanas (lun–dom) conservando el orden. */
export function groupDaysIntoWeeks(days: Date[]): Date[][] {
  const weeks: Date[][] = []
  let currentWeekStart: number | null = null
  for (const day of days) {
    const weekStart = startOfWeek(day, { weekStartsOn: 1 }).getTime()
    if (weekStart !== currentWeekStart) {
      weeks.push([day])
      currentWeekStart = weekStart
    } else {
      weeks[weeks.length - 1]?.push(day)
    }
  }
  return weeks
}

/** Meses (en escala 1-12) que intersectan el rango inclusivo [fromIso, toIso]. */
export function listMonthOptions(fromIso: string, toIso: string): MonthOption[] {
  const from = parseISO(fromIso)
  const to = parseISO(toIso)
  if (from.getTime() > to.getTime()) return []
  return eachMonthOfInterval({ start: from, end: to }).map((monthStart) => ({
    year: getYear(monthStart),
    month: getMonth(monthStart) + 1,
  }))
}

/** Ajusta el mes al rango: antes del inicio → primer mes; después del fin → último. */
export function clampMonthToRange(
  option: MonthOption,
  fromIso: string,
  toIso: string
): MonthOption {
  const from = parseISO(fromIso)
  const to = parseISO(toIso)
  if (from.getTime() > to.getTime()) return option
  const clamped = clamp(new Date(option.year, option.month - 1, 1), { start: from, end: to })
  return { year: getYear(clamped), month: getMonth(clamped) + 1 }
}

/**
 * Ajusta la fecha al rango: antes del inicio → inicio; después del fin → fin.
 * Sin rango completo devuelve la fecha tal cual.
 */
export function clampDateToRange(
  date: Date,
  fromIso: string | null | undefined,
  toIso: string | null | undefined
): Date {
  if (!fromIso || !toIso) return date
  return clamp(date, { start: parseISO(fromIso), end: parseISO(toIso) })
}

export function monthKey(option: MonthOption): string {
  return format(new Date(option.year, option.month - 1, 1), "yyyy-MM")
}

export function parseMonthKey(key: string): MonthOption | null {
  const [y, m] = key.split("-").map(Number)
  if (!Number.isInteger(y) || !Number.isInteger(m) || m < 1 || m > 12) return null
  return { year: y, month: m }
}

export function formatMonthLabel(option: MonthOption): string {
  const label = format(new Date(option.year, option.month - 1, 1), "MMMM yyyy", { locale: es })
  return label.charAt(0).toUpperCase() + label.slice(1)
}

/** Límites ISO del mes completo (para consultar registros). */
export function monthBoundsIso(option: MonthOption): { from: string; to: string } {
  const first = new Date(option.year, option.month - 1, 1)
  return { from: format(first, "yyyy-MM-dd"), to: format(endOfMonth(first), "yyyy-MM-dd") }
}

/** Fecha corta rotada en el encabezado: d/m/yyyy. */
export function formatDayHeader(date: Date): string {
  return format(date, "d/M/yyyy")
}

/**
 * Estados normalizados para el calendario: shortName garantizado (fallback a la
 * inicial del nombre) y en mayúsculas, tal como se escribe en las celdas.
 */
export function toStatusOptions(
  rows: Array<{ id: number; name: string; shortName: string | null; color: string | null }>
): CalendarStatusOption[] {
  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    shortName: (row.shortName ?? row.name.charAt(0)).trim().toUpperCase(),
    color: row.color,
  }))
}

/**
 * Busca el estado cuya inicial coincide con lo escrito (case-insensitive).
 * Empates: gana el primero en el orden dado (sortOrder de la configuración).
 */
export function matchStatusByInitial(
  initial: string,
  statuses: CalendarStatusOption[]
): CalendarStatusOption | null {
  const normalized = initial.trim().toUpperCase()
  if (normalized.length === 0) return null
  return statuses.find((status) => status.shortName.charAt(0) === normalized.charAt(0)) ?? null
}

export function recordKey(enrollmentId: number, date: string): string {
  return `${enrollmentId}|${date}`
}

/** Recuento de un estado para un estudiante sobre los días visibles. */
export function countStatusForEnrollment(
  enrollmentId: number,
  days: Date[],
  effectiveRecords: Record<string, number | null | undefined>,
  statusId: number
): number {
  let count = 0
  for (const day of days) {
    if (effectiveRecords[recordKey(enrollmentId, dateToIso(day))] === statusId) count += 1
  }
  return count
}
