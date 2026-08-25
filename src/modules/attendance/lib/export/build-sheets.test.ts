import { describe, expect, it } from "vitest"

import { recordKey } from "../calendar"
import type { AttendanceMonthRecords } from "../types"
import { buildAttendanceExportModel } from "./build-sheets"

const STATUSES = [
  { id: 1, name: "Presente", shortName: "P", color: "#22c55e" },
  { id: 2, name: "Falta", shortName: "F", color: "#ef4444" },
]

const ROSTER = [
  { enrollmentId: 10, firstName: "Zoila", lastName: "Areco", motherLastName: "Mamani" },
  { enrollmentId: 20, firstName: "Edyt", lastName: "Angelo", motherLastName: null },
]

const BASE_INPUT = {
  roster: ROSTER,
  statuses: STATUSES,
  includeWeekends: false,
  blankValues: false,
  blankRows: 0,
  courseName: "5to A",
  periodName: "GESTIÓN 2026",
  pageSize: "carta" as const,
  header: {
    institutionName: "CEA TARIJA ADULTOS",
    teacherName: "Mirta Tarifa Tarifa",
    logoDataUrl: null,
    subjectLabel: "Asignatura" as const,
    subjectName: "Textil y Confecciones",
    levelName: "Básico",
    periodName: "GESTIÓN 2026",
  },
}

describe("buildAttendanceExportModel", () => {
  it("arma un sheet por mes con días hábiles y semanas lun–dom", () => {
    const model = buildAttendanceExportModel({
      ...BASE_INPUT,
      months: [{ year: 2026, month: 2 }],
      records: {},
    })

    expect(model.sheets).toHaveLength(1)
    const sheet = model.sheets[0]
    expect(sheet.title).toBe("Febrero 2026")
    expect(sheet.days).toHaveLength(20)
    expect(sheet.dayInitials[0]).toBe("L")
    expect(sheet.weekSpans).toEqual([5, 5, 5, 5])
  })

  it("mapea registros a marcas y recuentos por estado", () => {
    const records: AttendanceMonthRecords = {
      [recordKey(10, "2026-02-02")]: 1,
      [recordKey(10, "2026-02-03")]: 1,
      [recordKey(10, "2026-02-04")]: 2,
    }
    const model = buildAttendanceExportModel({
      ...BASE_INPUT,
      months: [{ year: 2026, month: 2 }],
      records,
    })

    const row = model.sheets[0].roster.find((r) => r.enrollmentId === 10)
    expect(row?.fullName).toBe("Areco Mamani Zoila")
    expect(row?.marks.filter((mark) => mark !== null)).toHaveLength(3)
    expect(row?.totals).toEqual([2, 1])

    const other = model.sheets[0].roster.find((r) => r.enrollmentId === 20)
    expect(other?.totals).toEqual([0, 0])
  })

  it("ignora registros de otros meses", () => {
    const records: AttendanceMonthRecords = {
      [recordKey(10, "2026-02-02")]: 1,
      [recordKey(10, "2026-03-02")]: 2,
    }
    const model = buildAttendanceExportModel({
      ...BASE_INPUT,
      months: [
        { year: 2026, month: 2 },
        { year: 2026, month: 3 },
      ],
      records,
    })

    const february = model.sheets[0].roster.find((r) => r.enrollmentId === 10)
    const march = model.sheets[1].roster.find((r) => r.enrollmentId === 10)
    expect(february?.totals).toEqual([1, 0])
    expect(march?.totals).toEqual([0, 1])
  })

  it("con blankValues la planilla queda vacía (sin marcas ni recuentos)", () => {
    const records: AttendanceMonthRecords = {
      [recordKey(10, "2026-02-02")]: 1,
    }
    const model = buildAttendanceExportModel({
      ...BASE_INPUT,
      blankValues: true,
      months: [{ year: 2026, month: 2 }],
      records,
    })

    const row = model.sheets[0].roster.find((r) => r.enrollmentId === 10)
    expect(row?.marks.every((mark) => mark === null)).toBe(true)
    expect(row?.totals).toEqual([0, 0])
  })

  it("agrega filas en blanco numeradas al final", () => {
    const model = buildAttendanceExportModel({
      ...BASE_INPUT,
      blankRows: 3,
      months: [{ year: 2026, month: 2 }],
      records: { [recordKey(10, "2026-02-02")]: 1 },
    })

    const sheet = model.sheets[0]
    expect(sheet.roster).toHaveLength(5) // 2 estudiantes + 3 en blanco

    const blanks = sheet.roster.slice(2)
    expect(blanks.map((row) => row.enrollmentId)).toEqual([-1, -2, -3])
    for (const row of blanks) {
      expect(row.fullName).toBe("")
      expect(row.marks.every((mark) => mark === null)).toBe(true)
      expect(row.totals).toEqual([0, 0])
    }
  })

  it("sin blankRows no agrega filas extra", () => {
    const model = buildAttendanceExportModel({
      ...BASE_INPUT,
      blankRows: 0,
      months: [{ year: 2026, month: 2 }],
      records: {},
    })

    expect(model.sheets[0].roster).toHaveLength(2)
  })

  it("incluye fines de semana cuando corresponde", () => {
    const model = buildAttendanceExportModel({
      ...BASE_INPUT,
      includeWeekends: true,
      months: [{ year: 2026, month: 2 }],
      records: {},
    })

    const sheet = model.sheets[0]
    expect(sheet.days).toHaveLength(28)
    expect(sheet.dayInitials[0]).toBe("D")
    expect(sheet.weekSpans).toEqual([1, 7, 7, 7, 6])
  })
})
