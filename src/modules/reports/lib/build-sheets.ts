import { buildTree, computeFinal, computeScores, type GradeNode } from "@/modules/grades/lib/tree"
import type { GradeRecords, GradeRosterRow } from "@/modules/grades/lib/types"
import { formatStudentName } from "@/modules/students/lib/name"

import type {
  GradeReportHeader,
  GradeReportModel,
  GradeReportModule,
  GradeReportRow,
  GradeReportType,
  ModuleStats,
  CentralRow,
} from "./types"

/** Fracción de la nota máxima para considerar aprobado. */
const PASS_RATIO = 0.5

/**
 * Normaliza una nota a escala 0–100 (la nota ponderada en Bolivia es sobre 100).
 * El máximo de un módulo puede sumar más de 100 si hay varias categorías raíz;
 * el reporte siempre la expresa sobre 100.
 */
function normalizeScore(score: number | null, max: number): number | null {
  if (score === null) return null
  if (max <= 0) return score
  return (score / max) * 100
}

export interface SheetData {
  categories: Array<{
    id: number
    parentCategoryId: number | null
    name: string
    maxScore: number
    aggregationMethod: "AVERAGE" | "SUM"
    order: number
  }>
  items: Array<{
    id: number
    gradeCategoryId: number
    name: string
    maxScore: number
    order: number
  }>
  records: GradeRecords
}

export interface ModuleData {
  id: number
  name: string
  sheet: SheetData
}

export interface BuildModelInput {
  reportType: GradeReportType
  courseName: string
  periodName: string | null
  header: GradeReportHeader
  pageSize: GradeReportModel["pageSize"]
  /** Matrícula del curso (idéntica para todos los módulos). */
  roster: GradeRosterRow[]
  modules: ModuleData[]
}

function flattenLeaves(nodes: GradeNode[]): Array<{ id: number; name: string; maxScore: number }> {
  const out: Array<{ id: number; name: string; maxScore: number }> = []
  for (const node of nodes) {
    if (node.kind === "item") out.push({ id: node.id, name: node.name, maxScore: node.maxScore })
    else out.push(...flattenLeaves(node.children))
  }
  return out
}

function computeStats(rows: GradeReportRow[]): ModuleStats {
  const finals = rows.map((row) => row.final).filter((value) => value !== null) as number[]
  const passed = rows.filter(
    (row) => row.final !== null && row.finalMax > 0 && (row.final ?? 0) / row.finalMax >= PASS_RATIO
  ).length

  return {
    total: rows.length,
    withFinal: finals.length,
    men: rows.filter((row) => row.sex === "M").length,
    women: rows.filter((row) => row.sex === "F").length,
    passed,
    failed: finals.length - passed,
    noGrade: rows.length - finals.length,
    avg: finals.length > 0 ? finals.reduce((a, b) => a + b, 0) / finals.length : null,
    passRate: rows.length > 0 ? passed / rows.length : null,
  }
}

export function buildGradeReportModel(input: BuildModelInput): GradeReportModel {
  const baseModules = input.modules.map((module) => {
    const roots = buildTree(module.sheet.categories, module.sheet.items)
    const leafItems = flattenLeaves(roots)
    const rootCategories = roots
      .filter((root) => root.kind === "category")
      .map((root) => ({
        id: root.id,
        name: root.name,
        maxScore: root.maxScore,
        method: root.method,
      }))
    return { id: module.id, name: module.name, roots, leafItems, rootCategories }
  })

  const modules: GradeReportModule[] = baseModules.map((base) => {
    const records = input.modules.find((m) => m.id === base.id)?.sheet.records ?? {}
    const rows: GradeReportRow[] = input.roster.map((student) => {
      const { categoryScores, leafScores } = computeScores(
        base.roots,
        records,
        student.enrollmentId
      )
      const finalRes = computeFinal(base.roots, categoryScores)
      return {
        enrollmentId: student.enrollmentId,
        fullName: formatStudentName(student),
        sex: student.sex,
        leafScores: base.leafItems.map((item) => leafScores.get(item.id) ?? null),
        categoryTotals: base.rootCategories.map((root) => categoryScores.get(root.id) ?? null),
        final: normalizeScore(finalRes.score, finalRes.max),
        finalMax: 100,
      }
    })
    return { ...base, rows, stats: computeStats(rows) }
  })

  // Centralizador: matriz estudiantes × módulos con la nota final (sobre 100).
  const central: CentralRow[] = input.roster.map((student) => {
    const moduleTotals = modules.map((module) => {
      const row = module.rows.find((r) => r.enrollmentId === student.enrollmentId)
      return { score: row?.final ?? null, max: 100 }
    })
    const finals = moduleTotals
      .map((total) => total.score)
      .filter((value) => value !== null) as number[]
    const overallScore =
      finals.length > 0 ? finals.reduce((a, b) => a + b, 0) / finals.length : null
    return {
      enrollmentId: student.enrollmentId,
      fullName: formatStudentName(student),
      sex: student.sex,
      moduleTotals,
      overallScore,
      overallMax: 100,
    }
  })

  const overallStats: ModuleStats = {
    total: central.length,
    withFinal: central.filter((row) => row.overallScore !== null).length,
    men: central.filter((row) => row.sex === "M").length,
    women: central.filter((row) => row.sex === "F").length,
    passed: central.filter(
      (row) => row.overallScore !== null && (row.overallScore ?? 0) / 100 >= PASS_RATIO
    ).length,
    failed: central.filter(
      (row) => row.overallScore !== null && (row.overallScore ?? 0) / 100 < PASS_RATIO
    ).length,
    noGrade: central.filter((row) => row.overallScore === null).length,
    avg: (() => {
      const finals = central
        .map((row) => row.overallScore)
        .filter((value) => value !== null) as number[]
      return finals.length > 0 ? finals.reduce((a, b) => a + b, 0) / finals.length : null
    })(),
    passRate:
      central.length > 0
        ? central.filter(
            (row) => row.overallScore !== null && (row.overallScore ?? 0) / 100 >= PASS_RATIO
          ).length / central.length
        : null,
  }

  return {
    courseName: input.courseName,
    periodName: input.periodName,
    reportType: input.reportType,
    pageSize: input.pageSize,
    header: input.header,
    modules,
    central,
    overallStats,
  }
}

export function formatScore(score: number | null): string {
  if (score === null || score === undefined) return "—"
  return Number.isInteger(score) ? String(score) : score.toFixed(1)
}
