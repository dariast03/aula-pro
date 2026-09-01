import { GradeReportPdfDocument } from "../pdf/grade-document"
import type { Exporter, ExporterFile, GradeReportModel, GradeReportType } from "../types"

const INVALID_FILENAME_CHARS = /[\\/:*?"<>|]/g

const REPORT_TYPE_LABEL: Record<GradeReportType, string> = {
  sheets: "Planilla",
  central: "Centralizador",
  stats: "Estadísticas",
}

function buildFileName(model: GradeReportModel): string {
  const safeName = model.courseName.replace(INVALID_FILENAME_CHARS, "").trim() || "curso"
  const label = REPORT_TYPE_LABEL[model.reportType]
  const period = model.periodName ? ` - ${model.periodName}` : ""
  const raw = `Calificaciones - ${label} - ${safeName}${period}.pdf`
  return raw.replace(INVALID_FILENAME_CHARS, "").trim() || "Calificaciones.pdf"
}

export const pdfExporter: Exporter = {
  format: "pdf",
  label: "PDF",
  available: true,
  async build(model: GradeReportModel): Promise<ExporterFile> {
    const { pdf } = await import("@react-pdf/renderer")
    const blob = await pdf(<GradeReportPdfDocument model={model} />).toBlob()
    return {
      bytes: new Uint8Array(await blob.arrayBuffer()),
      defaultFileName: buildFileName(model),
      filters: [{ name: "PDF", extensions: ["pdf"] }],
    }
  },
}
