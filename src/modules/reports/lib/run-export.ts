import { documentDir, join } from "@tauri-apps/api/path"
import { save } from "@tauri-apps/plugin-dialog"
import { exists, mkdir, readFile, writeFile } from "@tauri-apps/plugin-fs"

import { getCourseCategoryInfo } from "@/modules/attendance/lib/api"
import { getPageSizeDefinition } from "@/modules/attendance/lib/export/page-sizes"
import { listModules } from "@/modules/courses/lib/api"
import { listGradeSheet } from "@/modules/grades/lib/api"

import { buildGradeReportModel, type ModuleData } from "./build-sheets"
import { getExporter } from "./registry"
import type { ExportResult, GradeReportHeader, GradeReportModel, GradeReportRequest } from "./types"

const LOGO_MIME_BY_EXTENSION: Record<string, string> = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
}

const INVALID_PATH_CHARS = /[\\/:*?"<>|]/g

function sanitizeSlug(name: string): string {
  return name.replace(INVALID_PATH_CHARS, "").trim().replace(/\s+/g, "-").slice(0, 50) || "curso"
}

async function resolveManagedFilePath(fileName: string, courseName: string): Promise<string> {
  const year = new Date().getFullYear()
  const courseSlug = sanitizeSlug(courseName)
  const docs = await documentDir()
  const baseDir = await join(docs, "Aula Pro", "Exports", "Reportes", String(year), courseSlug)
  await mkdir(baseDir, { recursive: true })

  let candidate = await join(baseDir, fileName)
  if (!(await exists(candidate))) return candidate

  const dot = fileName.lastIndexOf(".")
  const name = dot >= 0 ? fileName.slice(0, dot) : fileName
  const ext = dot >= 0 ? fileName.slice(dot) : ""
  for (let i = 1; i < 100; i += 1) {
    const alt = await join(baseDir, `${name} (${i})${ext}`)
    if (!(await exists(alt))) return alt
  }
  return candidate
}

/** Guarda una copia donde elija el usuario (botón Guardar como… del diálogo). */
export async function saveExportCopy(
  bytes: Uint8Array,
  suggestedName: string
): Promise<string | null> {
  const isPdf = suggestedName.toLowerCase().endsWith(".pdf")
  const targetPath = await save({
    defaultPath: suggestedName,
    filters: [
      isPdf ? { name: "PDF", extensions: ["pdf"] } : { name: "Excel", extensions: ["xlsx"] },
    ],
  })
  if (!targetPath) return null
  await writeFile(targetPath, bytes)
  return targetPath
}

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

async function resolveHeader(
  request: GradeReportRequest,
  categoryInfo: Awaited<ReturnType<typeof getCourseCategoryInfo>>
): Promise<GradeReportHeader> {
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
 * Construye el modelo del reporte (sin exportar). Lo usa el exportador y la
 * vista previa DEBUG para renderizar el componente antes de generar el PDF.
 */
export async function buildGradeReportModelAsync(
  request: GradeReportRequest
): Promise<GradeReportModel> {
  getPageSizeDefinition(request.pageSize)

  const moduleRows = await listModules(request.courseId)
  if (moduleRows.length === 0) {
    throw new Error("El curso no tiene módulos para reportar")
  }

  const sheetPromises = moduleRows.map(async (module) => {
    const sheet = await listGradeSheet(module.id)
    return { id: module.id, name: module.name, sheet } satisfies ModuleData
  })
  const modules = await Promise.all(sheetPromises)

  // La matrícula es idéntica en todos los módulos (pertenece al curso).
  const firstWithRoster = modules.find((module) => module.sheet.roster.length > 0)
  const roster = firstWithRoster?.sheet.roster ?? []

  const categoryInfo = await getCourseCategoryInfo(request.courseId)
  // Nombre "principal" del curso (el nivel o área, p. ej. "Básico"), en lugar
  // del nombre generado que incluye área + nivel + período.
  const principalName = categoryInfo?.name ?? request.courseName
  const header = await resolveHeader(request, categoryInfo)

  return buildGradeReportModel({
    reportType: request.reportType,
    courseName: principalName,
    periodName: request.periodName,
    header,
    pageSize: request.pageSize,
    roster,
    modules,
  })
}

/**
 * Orquestador de reportes de calificaciones:
 * 1. arma el modelo agnóstico del formato,
 * 2. delega al exporter registrado y guarda en DOCUMENTS/Aula Pro/Exports/Reportes.
 */
export async function runGradeReportExport(request: GradeReportRequest): Promise<ExportResult> {
  const model = await buildGradeReportModelAsync(request)

  const exporter = await getExporter(request.format)
  const file = await exporter.build(model)

  const filePath = await resolveManagedFilePath(file.defaultFileName, model.courseName)
  await writeFile(filePath, file.bytes)
  return {
    outcome: "saved",
    filePath,
    fileName: file.defaultFileName,
    bytes: file.bytes,
  }
}

export type { GradeReportModel }
