import { inflateSync } from "node:zlib"

import { renderToBuffer } from "@react-pdf/renderer"
import { describe, expect, it } from "vitest"

import { recordKey } from "../calendar"
import { buildAttendanceExportModel } from "./build-sheets"
import { AttendancePdfDocument } from "./pdf/attendance-document"

const STATUSES = [
  { id: 1, name: "Presente", shortName: "P", color: "#22c55e" },
  { id: 2, name: "Falta", shortName: "F", color: "#ef4444" },
]

const BASE_INPUT = {
  roster: [{ enrollmentId: 1, firstName: "Zoila", lastName: "Areco", motherLastName: "Mamani" }],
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

/** Cuenta operaciones de texto (TJ) en todos los content streams del PDF. */
function countTextOps(buffer: Uint8Array): number {
  const raw = Buffer.from(buffer).toString("latin1")
  let count = 0
  for (const match of raw.matchAll(/stream\r?\n([\s\S]*?)endstream/g)) {
    try {
      const ops = inflateSync(Buffer.from(match[1], "latin1")).toString("latin1")
      count += ops.split("\n").filter((line) => line.includes("TJ")).length
    } catch {
      // stream sin deflate
    }
  }
  return count
}

/**
 * Decodifica el texto de cada operación TJ (hex concatenado, ignorando el
 * kerning) y lo devuelve en una lista.
 */
function extractTextLines(buffer: Uint8Array): string[] {
  const raw = Buffer.from(buffer).toString("latin1")
  const lines: string[] = []
  for (const match of raw.matchAll(/stream\r?\n([\s\S]*?)endstream/g)) {
    try {
      const ops = inflateSync(Buffer.from(match[1], "latin1")).toString("latin1")
      for (const line of ops.split("\n")) {
        if (!line.includes("TJ")) continue
        const hex = [...line.matchAll(/<([0-9a-fA-F]+)>/g)].map((h) => h[1]).join("")
        if (hex.length > 0) lines.push(Buffer.from(hex, "hex").toString("latin1"))
      }
    } catch {
      // stream sin deflate
    }
  }
  return lines
}

describe("AttendancePdfDocument (smoke)", () => {
  it("renderiza un PDF válido con la planilla y texto visible", async () => {
    const model = buildAttendanceExportModel({
      ...BASE_INPUT,
      months: [
        { year: 2026, month: 2 },
        { year: 2026, month: 3 },
      ],
      records: { [recordKey(1, "2026-02-02")]: 1 },
    })

    const buffer = await renderToBuffer(<AttendancePdfDocument model={model} />)
    const head = Buffer.from(buffer.subarray(0, 5)).toString()
    expect(head).toBe("%PDF-")
    expect(buffer.length).toBeGreaterThan(1000)
    // Febrero: 20 días hábiles + nombres de estado + encabezado → mucho texto.
    expect(countTextOps(buffer)).toBeGreaterThanOrEqual(20)
    // Los nombres de estado rotados se dibujan completos en una sola línea
    // (sin silabeo "Pre-sente").
    const textLines = extractTextLines(buffer)
    expect(textLines).toContain("Presente")
    expect(textLines).toContain("2/2/2026")
  })

  it("renderiza la versión sin valores", async () => {
    const model = buildAttendanceExportModel({
      ...BASE_INPUT,
      includeWeekends: true,
      blankValues: true,
      periodName: null,
      months: [{ year: 2026, month: 2 }],
      records: { [recordKey(1, "2026-02-02")]: 1 },
    })

    const buffer = await renderToBuffer(<AttendancePdfDocument model={model} />)
    expect(Buffer.from(buffer.subarray(0, 5)).toString()).toBe("%PDF-")
    expect(countTextOps(buffer)).toBeGreaterThanOrEqual(20)
  })

  it("renderiza en oficio (tamaño de hoja configurable)", async () => {
    const model = buildAttendanceExportModel({
      ...BASE_INPUT,
      pageSize: "oficio" as const,
      header: { ...BASE_INPUT.header, subjectLabel: "Área" as const, levelName: null },
      months: [{ year: 2026, month: 2 }],
      records: {},
    })

    const buffer = await renderToBuffer(<AttendancePdfDocument model={model} />)
    expect(Buffer.from(buffer.subarray(0, 5)).toString()).toBe("%PDF-")
    expect(countTextOps(buffer)).toBeGreaterThanOrEqual(20)
  })
})
