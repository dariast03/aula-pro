import { writeXlsx } from "hucre/xlsx"

import type { Exporter, ExporterFile, GradeReportModel } from "../types"

const INVALID_FILENAME_CHARS = /[\\/:*?"<>|]/g

function sheetName(name: string): string {
  // Excel limita nombres de hoja a 31 caracteres y no permite ciertos caracteres.
  return name.replace(/[\\/?*[\]:]/g, "").slice(0, 31) || "Hoja"
}

function buildFileName(model: GradeReportModel): string {
  const safeName = model.courseName.replace(INVALID_FILENAME_CHARS, "").trim() || "curso"
  const period = model.periodName ? ` - ${model.periodName}` : ""
  return `Calificaciones - ${safeName}${period}.xlsx`.replace(INVALID_FILENAME_CHARS, "").trim()
}

function numFmt(value: number | null): number | string {
  return value === null ? "" : value
}

export const xlsxExporter: Exporter = {
  format: "xlsx",
  label: "Excel",
  available: true,
  async build(model: GradeReportModel): Promise<ExporterFile> {
    const sheets = buildSheets(model)
    const bytes = await writeXlsx({ sheets })
    return {
      bytes,
      defaultFileName: buildFileName(model),
      filters: [{ name: "Excel", extensions: ["xlsx"] }],
    }
  },
}

type Column = {
  header: string
  key: string
  width?: number
  numFmt?: string
}

function buildSheets(model: GradeReportModel) {
  if (model.reportType === "central") return buildCentralSheet(model)
  if (model.reportType === "stats") return buildStatsSheet(model)
  return buildPlanillaSheets(model)
}

function buildPlanillaSheets(model: GradeReportModel) {
  const sheets: Array<{
    name: string
    columns: Column[]
    data: Record<string, number | string>[]
    freezePane?: { rows: number; columns?: number }
  }> = []

  for (const module of model.modules) {
    if (module.leafItems.length === 0) continue
    const columns: Column[] = [
      { header: "Nº", key: "n", width: 5 },
      { header: "APELLIDOS Y NOMBRES", key: "name", width: 30 },
      ...module.leafItems.map((item) => ({
        header: `${item.name} /${item.maxScore}`,
        key: `i${item.id}`,
        width: 14,
        numFmt: "0.0",
      })),
      ...module.rootCategories.map((root) => ({
        header: root.name,
        key: `c${root.id}`,
        width: 10,
        numFmt: "0.0",
      })),
      { header: "FINAL", key: "final", width: 10, numFmt: "0.0" },
    ]

    const data = module.rows.map((row, index) => {
      const record: Record<string, number | string> = { n: index + 1, name: row.fullName }
      module.leafItems.forEach((item, itemIndex) => {
        record[`i${item.id}`] = numFmt(row.leafScores[itemIndex] ?? null)
      })
      module.rootCategories.forEach((root, rootIndex) => {
        record[`c${root.id}`] = numFmt(row.categoryTotals[rootIndex] ?? null)
      })
      record.final = row.final === null ? "" : row.final
      return record
    })

    sheets.push({
      name: sheetName(module.name),
      columns,
      data,
      freezePane: { rows: 1, columns: 2 },
    })
  }

  return sheets
}

function buildCentralSheet(model: GradeReportModel) {
  const columns: Column[] = [
    { header: "Nº", key: "n", width: 5 },
    { header: "APELLIDOS Y NOMBRES", key: "name", width: 30 },
    ...model.modules.map((module) => ({
      header: module.name,
      key: `m${module.id}`,
      width: 14,
      numFmt: "0.0",
    })),
    { header: "FINAL", key: "final", width: 12, numFmt: "0.0" },
  ]

  const data = model.central.map((row, index) => {
    const record: Record<string, number | string> = { n: index + 1, name: row.fullName }
    model.modules.forEach((module, moduleIndex) => {
      record[`m${module.id}`] = numFmt(row.moduleTotals[moduleIndex]?.score ?? null)
    })
    record.final = row.overallScore === null ? "" : row.overallScore
    return record
  })

  return [{ name: "Centralizador", columns, data, freezePane: { rows: 1, columns: 2 } }]
}

function buildStatsSheet(model: GradeReportModel) {
  const columns: Column[] = [
    { header: "Módulo", key: "modulo", width: 24 },
    { header: "Total", key: "total", width: 8 },
    { header: "C/Nota", key: "conNota", width: 8 },
    { header: "Varones", key: "varones", width: 8 },
    { header: "Mujeres", key: "mujeres", width: 8 },
    { header: "Aprueban", key: "aprueban", width: 9 },
    { header: "Reprueban", key: "reprueban", width: 9 },
    { header: "Sin nota", key: "sinNota", width: 8 },
    { header: "Promedio", key: "promedio", width: 9, numFmt: "0.0" },
    { header: "% Aprueba", key: "porcentaje", width: 10 },
  ]

  const statsOf = (m: GradeReportModel["overallStats"]) => ({
    total: m.total,
    conNota: m.withFinal,
    varones: m.men,
    mujeres: m.women,
    aprueban: m.passed,
    reprueban: m.failed,
    sinNota: m.noGrade,
    promedio: m.avg === null ? "" : m.avg,
    porcentaje: m.passRate === null ? "" : `${Math.round(m.passRate * 100)}%`,
  })

  const data: Array<Record<string, number | string>> = [
    ...model.modules.map((module) => ({
      modulo: module.name,
      ...statsOf(module.stats),
    })),
    { modulo: "GENERAL", ...statsOf(model.overallStats) },
  ]

  return [{ name: "Estadísticas", columns, data, freezePane: { rows: 1 } }]
}
