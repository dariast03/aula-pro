import type { MonthOption } from "../calendar"
import type { CalendarStatusOption } from "../types"
import type { ExportPageSizeId } from "./page-sizes"

export type ExportFormat = "pdf" | "xlsx"

export type ExportScope = "all" | "current" | "custom"

/** Lo que la UI pide exportar: opciones sin datos. */
export interface AttendanceExportRequest {
  format: ExportFormat
  scope: ExportScope
  courseId: number
  courseName: string
  periodName: string | null
  /** Rango del período activo (para scope "all" y para validar "custom"). */
  periodFromIso: string | null
  periodToIso: string | null
  /** Mes visible actualmente (scope "current"). */
  currentMonth: MonthOption
  /** Meses elegidos manualmente (scope "custom"). */
  customMonths: MonthOption[]
  /** Planilla vacía: sin marcas ni recuentos, solo estructura y nombres. */
  blankValues: boolean
  /** Filas vacías extra al final (para anotar estudiantes a mano). */
  blankRows: number
  showWeekends: boolean
  statuses: CalendarStatusOption[]
  pageSize: ExportPageSizeId
  /** Datos del encabezado institucional. */
  institutionName: string
  teacherName: string | null
  /** Data URL o ruta local del logo institucional (opcional). */
  logoUrl: string | null
}

/**
 * Encabezado del documento: datos institucionales y de contexto, ya
 * resueltos (área vs. asignatura, nivel, logo embebible).
 */
export interface AttendanceExportHeader {
  institutionName: string
  teacherName: string | null
  logoDataUrl: string | null
  /** "Área" si el curso apunta a una categoría raíz; "Asignatura" si es un nivel. */
  subjectLabel: "Asignatura" | "Área"
  subjectName: string | null
  /** Nombre del nivel (categoría hija); null si el curso apunta a un área. */
  levelName: string | null
  periodName: string | null
}

/** Una fila de la planilla: marca por día + recuentos por estado. */
export interface AttendanceSheetRow {
  enrollmentId: number
  fullName: string
  /** Marca por día, alineada con `days` (null = sin registro). */
  marks: Array<number | null>
  /** Recuento por estado, alineado con `statuses`. */
  totals: number[]
}

export interface AttendanceSheetModel {
  month: MonthOption
  title: string
  days: Date[]
  dayInitials: string[]
  /** Cantidad de días por grupo semanal (colSpans). */
  weekSpans: number[]
  roster: AttendanceSheetRow[]
  statuses: CalendarStatusOption[]
}

/** Modelo resuelto (datos + opciones): único insumo de cualquier exporter. */
export interface AttendanceExportModel {
  courseName: string
  periodName: string | null
  blankValues: boolean
  pageSize: ExportPageSizeId
  header: AttendanceExportHeader
  sheets: AttendanceSheetModel[]
}

export interface ExporterFile {
  bytes: Uint8Array
  defaultFileName: string
  filters: Array<{ name: string; extensions: string[] }>
}

/**
 * Estrategia de exportación. Cada formato implementa build() sobre el mismo
 * modelo; el registro resuelve la estrategia sin que la UI sepa de detalles.
 */
export interface Exporter {
  format: ExportFormat
  label: string
  available: boolean
  build(model: AttendanceExportModel): Promise<ExporterFile>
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
