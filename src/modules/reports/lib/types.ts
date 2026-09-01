import type { ExportPageSizeId } from "@/modules/attendance/lib/export/page-sizes"
import type { GradeNode } from "@/modules/grades/lib/tree"

export type GradeReportType = "sheets" | "central" | "stats"
export type ReportFormat = "pdf" | "xlsx"

/** Lo que la UI pide exportar: opciones sin datos. */
export interface GradeReportRequest {
  format: ReportFormat
  reportType: GradeReportType
  courseId: number
  courseName: string
  periodName: string | null
  pageSize: ExportPageSizeId
  institutionName: string
  teacherName: string | null
  logoUrl: string | null
}

/** Encabezado institucional resuelto (área/asignatura, nivel, logo embebible). */
export interface GradeReportHeader {
  institutionName: string
  teacherName: string | null
  logoDataUrl: string | null
  subjectLabel: "Asignatura" | "Área"
  subjectName: string | null
  levelName: string | null
  periodName: string | null
}

export interface ModuleStats {
  total: number
  withFinal: number
  men: number
  women: number
  passed: number
  failed: number
  noGrade: number
  /** Promedio de las notas finales (solo estudiantes con nota). */
  avg: number | null
  /** Aprobados sobre el total. */
  passRate: number | null
}

export interface GradeReportRow {
  enrollmentId: number
  fullName: string
  sex: string | null
  /** Nota por ítem hoja (null = sin nota). Alineado con module.leafItems. */
  leafScores: Array<number | null>
  /** Subtotales por categoría raíz (null = sin datos). Alineado con module.rootCategories. */
  categoryTotals: Array<number | null>
  final: number | null
  finalMax: number
}

export interface GradeReportModule {
  id: number
  name: string
  roots: GradeNode[]
  leafItems: Array<{ id: number; name: string; maxScore: number }>
  rootCategories: Array<{ id: number; name: string; maxScore: number; method: string }>
  rows: GradeReportRow[]
  stats: ModuleStats
}

export interface CentralRow {
  enrollmentId: number
  fullName: string
  sex: string | null
  /** Alineado con modules: nota final por módulo. */
  moduleTotals: Array<{ score: number | null; max: number }>
  overallScore: number | null
  overallMax: number
}

/** Modelo resuelto: único insumo de cualquier exporter. */
export interface GradeReportModel {
  courseName: string
  periodName: string | null
  reportType: GradeReportType
  pageSize: ExportPageSizeId
  header: GradeReportHeader
  modules: GradeReportModule[]
  central: CentralRow[]
  overallStats: ModuleStats
}

export interface ExporterFile {
  bytes: Uint8Array
  defaultFileName: string
  filters: Array<{ name: string; extensions: string[] }>
}

export interface Exporter {
  format: ReportFormat
  label: string
  available: boolean
  build(model: GradeReportModel): Promise<ExporterFile>
}

export type ExportOutcome = "saved" | "cancelled"

export interface ExportSuccess {
  outcome: "saved"
  filePath: string
  fileName: string
  bytes: Uint8Array
}

export interface ExportCancelled {
  outcome: "cancelled"
}

export type ExportResult = ExportSuccess | ExportCancelled
