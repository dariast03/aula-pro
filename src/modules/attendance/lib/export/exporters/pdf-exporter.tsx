import { AttendancePdfDocument } from "../pdf/attendance-document"
import type { AttendanceExportModel, Exporter, ExporterFile } from "../types"

const INVALID_FILENAME_CHARS = /[\\/:*?"<>|]/g

function buildFileName(model: AttendanceExportModel): string {
  const safeName = model.courseName.replace(INVALID_FILENAME_CHARS, "").trim() || "curso"
  const first = model.sheets[0]
  const last = model.sheets[model.sheets.length - 1]

  // Nombre claro: incluye año/curso/periodo/mes para que se entienda en DOCUMENTS.
  let suffix = ""
  if (model.sheets.length === 1 && first) {
    suffix = ` - ${first.title}`
  } else if (model.periodName) {
    suffix = ` - ${model.periodName}`
  } else if (first && last) {
    suffix = first.title === last.title ? ` - ${first.title}` : ` - ${first.title} a ${last.title}`
  }

  const raw = `Asistencia - ${safeName}${suffix}.pdf`
  return raw.replace(INVALID_FILENAME_CHARS, "").trim() || "Asistencia.pdf"
}

/**
 * Exporter PDF. Importa @react-pdf/renderer, pero este módulo solo se carga
 * vía import() dinámico desde el registry: el bundle principal no lo paga.
 */
export const pdfExporter: Exporter = {
  format: "pdf",
  label: "PDF",
  available: true,
  async build(model: AttendanceExportModel): Promise<ExporterFile> {
    const { pdf } = await import("@react-pdf/renderer")
    const blob = await pdf(<AttendancePdfDocument model={model} />).toBlob()
    return {
      bytes: new Uint8Array(await blob.arrayBuffer()),
      defaultFileName: buildFileName(model),
      filters: [{ name: "PDF", extensions: ["pdf"] }],
    }
  },
}
