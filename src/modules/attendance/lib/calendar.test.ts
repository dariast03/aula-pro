import { describe, expect, it } from "vitest"

import {
  clampDateToRange,
  clampMonthToRange,
  countStatusForEnrollment,
  dateToIso,
  formatDayHeader,
  getDayInitial,
  getVisibleMonthDays,
  groupDaysIntoWeeks,
  isWeekend,
  isoToDate,
  listMonthOptions,
  matchStatusByInitial,
  monthBoundsIso,
  monthKey,
  parseMonthKey,
  recordKey,
  toStatusOptions,
} from "./calendar"
import type { CalendarStatusOption } from "./types"

// Febrero 2026: empieza domingo 1 y termina sábado 28.
const STATUSES: CalendarStatusOption[] = [
  { id: 1, name: "Presente", shortName: "P", color: "#22c55e" },
  { id: 2, name: "Falta", shortName: "F", color: "#ef4444" },
  { id: 3, name: "Retraso", shortName: "R", color: "#f59e0b" },
]

describe("getVisibleMonthDays", () => {
  it("excluye fines de semana por defecto", () => {
    const days = getVisibleMonthDays(2026, 2, false)
    expect(days).toHaveLength(20)
    for (const day of days) {
      expect(isWeekend(day)).toBe(false)
    }
    expect(dateToIso(days[0])).toBe("2026-02-02")
    expect(dateToIso(days[days.length - 1])).toBe("2026-02-27")
  })

  it("incluye todos los días del mes cuando hay fines de semana", () => {
    expect(getVisibleMonthDays(2026, 2, true)).toHaveLength(28)
  })
})

describe("groupDaysIntoWeeks", () => {
  it("agrupa por semana lun–dom y numera en orden", () => {
    const weeks = groupDaysIntoWeeks(getVisibleMonthDays(2026, 2, false))
    expect(weeks).toHaveLength(4)
    expect(dateToIso(weeks[0][0])).toBe("2026-02-02")
    expect(weeks[0]).toHaveLength(5)
    expect(weeks[3]).toHaveLength(5)
  })

  it("la primera semana puede quedar corta cuando el mes empieza fin de semana", () => {
    const weeks = groupDaysIntoWeeks(getVisibleMonthDays(2026, 2, true))
    expect(weeks).toHaveLength(5)
    expect(weeks[0]).toHaveLength(1)
    expect(dateToIso(weeks[0][0])).toBe("2026-02-01")
  })
})

describe("listMonthOptions", () => {
  it("lista los meses que intersectan el rango", () => {
    const options = listMonthOptions("2025-11-15", "2026-02-28")
    expect(options).toEqual([
      { year: 2025, month: 11 },
      { year: 2025, month: 12 },
      { year: 2026, month: 1 },
      { year: 2026, month: 2 },
    ])
  })

  it("devuelve vacío si el rango es inválido", () => {
    expect(listMonthOptions("2026-03-01", "2026-02-01")).toEqual([])
  })
})

describe("clampMonthToRange", () => {
  const from = "2026-02-01"
  const to = "2026-06-30"

  it("clampea meses antes del rango al primero", () => {
    expect(clampMonthToRange({ year: 2025, month: 11 }, from, to)).toEqual({
      year: 2026,
      month: 2,
    })
  })

  it("clampea meses después del rango al último", () => {
    expect(clampMonthToRange({ year: 2027, month: 1 }, from, to)).toEqual({
      year: 2026,
      month: 6,
    })
  })

  it("mantiene un mes dentro del rango", () => {
    expect(clampMonthToRange({ year: 2026, month: 4 }, from, to)).toEqual({
      year: 2026,
      month: 4,
    })
  })
})

describe("clampDateToRange", () => {
  const from = "2026-02-01"
  const to = "2026-06-30"

  it("clampea fechas antes del rango al inicio", () => {
    expect(dateToIso(clampDateToRange(new Date(2025, 11, 15), from, to))).toBe("2026-02-01")
  })

  it("clampea fechas después del rango al fin", () => {
    expect(dateToIso(clampDateToRange(new Date(2026, 7, 24), from, to))).toBe("2026-06-30")
  })

  it("mantiene una fecha dentro del rango", () => {
    expect(dateToIso(clampDateToRange(new Date(2026, 2, 15), from, to))).toBe("2026-03-15")
  })

  it("sin rango devuelve la fecha tal cual", () => {
    expect(clampDateToRange(new Date(2026, 7, 24), null, null)).toEqual(new Date(2026, 7, 24))
  })
})

describe("monthKey / parseMonthKey", () => {
  it("hace round trip", () => {
    const option = { year: 2026, month: 2 }
    expect(monthKey(option)).toBe("2026-02")
    expect(parseMonthKey("2026-02")).toEqual(option)
  })

  it("rechaza claves inválidas", () => {
    expect(parseMonthKey("2026-13")).toBeNull()
    expect(parseMonthKey("nope")).toBeNull()
  })
})

describe("monthBoundsIso", () => {
  it("devuelve el mes completo", () => {
    expect(monthBoundsIso({ year: 2026, month: 2 })).toEqual({
      from: "2026-02-01",
      to: "2026-02-28",
    })
  })
})

describe("day helpers", () => {
  it("iniciales de día en español", () => {
    expect(getDayInitial(new Date(2026, 1, 2))).toBe("L")
    expect(getDayInitial(new Date(2026, 1, 4))).toBe("Mi")
    expect(getDayInitial(new Date(2026, 1, 1))).toBe("D")
  })

  it("formato de encabezado rotado d/m/yyyy", () => {
    expect(formatDayHeader(new Date(2026, 1, 2))).toBe("2/2/2026")
  })

  it("dateToIso e isoToDate hacen round trip", () => {
    expect(dateToIso(isoToDate("2026-02-02"))).toBe("2026-02-02")
  })
})

describe("matchStatusByInitial", () => {
  it("coincide sin importar mayúsculas/minúsculas", () => {
    expect(matchStatusByInitial("p", STATUSES)?.id).toBe(1)
    expect(matchStatusByInitial("F", STATUSES)?.id).toBe(2)
  })

  it("devuelve null para inicial desconocida o vacía", () => {
    expect(matchStatusByInitial("X", STATUSES)).toBeNull()
    expect(matchStatusByInitial("", STATUSES)).toBeNull()
  })

  it("en empate gana el primero del orden dado", () => {
    const duplicated: CalendarStatusOption[] = [
      { id: 10, name: "Uno", shortName: "P", color: null },
      { id: 20, name: "Dos", shortName: "P", color: null },
    ]
    expect(matchStatusByInitial("P", duplicated)?.id).toBe(10)
  })
})

describe("toStatusOptions", () => {
  it("usa el shortName en mayúsculas", () => {
    expect(toStatusOptions([{ id: 1, name: "Presente", shortName: "p", color: null }])).toEqual([
      { id: 1, name: "Presente", shortName: "P", color: null },
    ])
  })

  it("hace fallback a la inicial del nombre", () => {
    expect(
      toStatusOptions([{ id: 1, name: "Permiso", shortName: null, color: null }])[0]?.shortName
    ).toBe("P")
  })
})

describe("records helpers", () => {
  const days = getVisibleMonthDays(2026, 2, false)

  it("recordKey compone la clave estable", () => {
    expect(recordKey(3, "2026-02-02")).toBe("3|2026-02-02")
  })

  it("cuenta solo los días visibles del estado dado", () => {
    const records: Record<string, number> = {
      [recordKey(1, "2026-02-02")]: 1,
      [recordKey(1, "2026-02-03")]: 1,
      [recordKey(1, "2026-02-04")]: 2,
    }
    const edits: Record<string, number | null> = {
      [recordKey(1, "2026-02-03")]: null,
      [recordKey(1, "2026-02-05")]: 3,
    }
    const effective = { ...records, ...edits }

    expect(countStatusForEnrollment(1, days, effective, 1)).toBe(1)
    expect(countStatusForEnrollment(1, days, effective, 2)).toBe(1)
    expect(countStatusForEnrollment(1, days, effective, 3)).toBe(1)
    expect(countStatusForEnrollment(2, days, effective, 1)).toBe(0)
  })
})
