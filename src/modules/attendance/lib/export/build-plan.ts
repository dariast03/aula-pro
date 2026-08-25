import { listMonthOptions, monthBoundsIso, monthKey, type MonthOption } from "../calendar"
import type { ExportScope } from "./types"

export interface ExportPlanInput {
  scope: ExportScope
  /** Mes visible actualmente (scope "current"). */
  currentMonth: MonthOption
  /** Meses elegidos manualmente (scope "custom"). */
  customMonths?: MonthOption[]
  /** Rango del período activo; sin él, solo se considera el mes actual. */
  periodFromIso?: string | null
  periodToIso?: string | null
}

/**
 * Resuelve qué meses exportar según el alcance:
 * - "all": todos los meses del período seleccionado.
 * - "current": solo el mes que se está viendo.
 * - "custom": los meses elegidos, validados contra el período.
 */
export function resolveExportMonths(input: ExportPlanInput): MonthOption[] {
  const { scope, currentMonth, customMonths, periodFromIso, periodToIso } = input

  if (scope === "current") return [currentMonth]

  const fromIso = periodFromIso || monthBoundsIso(currentMonth).from
  const toIso = periodToIso || monthBoundsIso(currentMonth).to
  const periodMonths = listMonthOptions(fromIso, toIso)

  if (scope === "custom") {
    const wanted = new Set((customMonths ?? []).map(monthKey))
    return periodMonths.filter((month) => wanted.has(monthKey(month)))
  }

  return periodMonths
}
