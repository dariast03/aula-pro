import { describe, expect, it } from "vitest"

import { monthKey } from "../calendar"
import { resolveExportMonths } from "./build-plan"

// Período: febrero–junio 2026.
const PERIOD = { periodFromIso: "2026-02-01", periodToIso: "2026-06-30" }
const CURRENT = { year: 2026, month: 3 }

function keys(months: Array<{ year: number; month: number }>): string[] {
  return months.map(monthKey)
}

describe("resolveExportMonths", () => {
  it('"all" devuelve todos los meses del período', () => {
    const months = resolveExportMonths({ scope: "all", currentMonth: CURRENT, ...PERIOD })
    expect(keys(months)).toEqual(["2026-02", "2026-03", "2026-04", "2026-05", "2026-06"])
  })

  it('"all" sin período cae al mes actual', () => {
    const months = resolveExportMonths({
      scope: "all",
      currentMonth: CURRENT,
      periodFromIso: null,
      periodToIso: null,
    })
    expect(keys(months)).toEqual(["2026-03"])
  })

  it('"current" devuelve solo el mes visible', () => {
    const months = resolveExportMonths({ scope: "current", currentMonth: CURRENT, ...PERIOD })
    expect(months).toEqual([CURRENT])
  })

  it('"custom" filtra los meses elegidos dentro del período', () => {
    const months = resolveExportMonths({
      scope: "custom",
      currentMonth: CURRENT,
      customMonths: [
        { year: 2026, month: 2 },
        { year: 2026, month: 5 },
      ],
      ...PERIOD,
    })
    expect(keys(months)).toEqual(["2026-02", "2026-05"])
  })

  it('"custom" ignora meses fuera del período', () => {
    const months = resolveExportMonths({
      scope: "custom",
      currentMonth: CURRENT,
      customMonths: [
        { year: 2025, month: 11 },
        { year: 2026, month: 4 },
      ],
      ...PERIOD,
    })
    expect(keys(months)).toEqual(["2026-04"])
  })

  it('"custom" sin selección devuelve vacío', () => {
    const months = resolveExportMonths({
      scope: "custom",
      currentMonth: CURRENT,
      customMonths: [],
      ...PERIOD,
    })
    expect(months).toEqual([])
  })
})
