import { save } from "@tauri-apps/plugin-dialog"
import { readFile, writeFile } from "@tauri-apps/plugin-fs"

import { listAttendanceMonth, getCourseCategoryInfo } from "../api"
import { monthBoundsIso } from "../calendar"
import { resolveExportMonths } from "./build-plan"
import { buildAttendanceExportModel } from "./build-sheets"
import { getPageSizeDefinition } from "./page-sizes"
import { getExporter } from "./registry"
import type { AttendanceExportHeader, AttendanceExportRequest, ExportOutcome } from "./types"

const LOGO_MIME_BY_EXTENSION: Record<string, string> = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
}

/** Logo embebible para el PDF: data URLs pasan tal cual; rutas locales se leen. */
async function resolveLogoDataUrl(logoUrl: string | null): Promise<string | null> {
  if (!logoUrl) return null
  if (logoUrl.startsWith("data:")) return logoUrl

  try {
    const extension = logoUrl.slice(Math.max(0, logoUrl.lastIndexOf("."))).toLowerCase()
    const mime = LOGO_MIME_BY_EXTENSION[extension]
    if (!mime) return null
    const bytes = await readFile(logoUrl)
    let binary = ""
    for (const byte of bytes) binary += String.fromCharCode(byte)
    return `data:${mime};base64,${btoa(binary)}`
  } catch {
    return null
  }
}

/**
 * Encabezado institucional: área vs. asignatura/nivel según la jerarquía de
 * la categoría del curso, docente, institución y logo.
 */
async function resolveHeader(request: AttendanceExportRequest): Promise<AttendanceExportHeader> {
  const categoryInfo = await getCourseCategoryInfo(request.courseId)

  return {
    institutionName: request.institutionName,
    teacherName: request.teacherName,
    logoDataUrl: await resolveLogoDataUrl(request.logoUrl),
    subjectLabel: categoryInfo?.parentName ? "Asignatura" : "Área",
    subjectName: categoryInfo?.parentName ?? categoryInfo?.name ?? null,
    levelName: categoryInfo?.parentName ? categoryInfo.name : null,
    periodName: request.periodName,
  }
}

/**
 * Orquestador de exportación:
 * 1. resuelve los meses según el alcance,
 * 2. trae los registros del rango completo (una sola query),
 * 3. arma el modelo agnóstico del formato,
 * 4. delega al exporter registrado y guarda con diálogo nativo.
 */
export async function runAttendanceExport(
  request: AttendanceExportRequest
): Promise<ExportOutcome> {
  const months = resolveExportMonths({
    scope: request.scope,
    currentMonth: request.currentMonth,
    customMonths: request.customMonths,
    periodFromIso: request.periodFromIso,
    periodToIso: request.periodToIso,
  })
  if (months.length === 0) {
    throw new Error("No hay meses para exportar en la selección actual")
  }
  // Tamaño de hoja validado temprano (falla rápido si es desconocido).
  getPageSizeDefinition(request.pageSize)

  const first = monthBoundsIso(months[0]).from
  const last = monthBoundsIso(months[months.length - 1]).to
  const [data, header] = await Promise.all([
    listAttendanceMonth(request.courseId, first, last),
    resolveHeader(request),
  ])

  const model = buildAttendanceExportModel({
    months,
    roster: data.roster,
    records: data.records,
    statuses: request.statuses,
    includeWeekends: request.showWeekends,
    blankValues: request.blankValues,
    blankRows: request.blankRows,
    courseName: request.courseName,
    periodName: request.periodName,
    pageSize: request.pageSize,
    header,
  })

  const exporter = await getExporter(request.format)
  const file = await exporter.build(model)

  const filePath = await save({
    defaultPath: file.defaultFileName,
    filters: file.filters,
  })
  if (!filePath) return "cancelled"

  await writeFile(filePath, file.bytes)
  return "saved"
}
