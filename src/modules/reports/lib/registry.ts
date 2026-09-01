import type { Exporter, ReportFormat } from "./types"

type ExporterLoader = () => Promise<Exporter>

/**
 * Registro de estrategias por formato. Los loaders son lazy: el bundle
 * principal no carga @react-pdf/renderer hasta exportar de verdad.
 */
const LOADERS: Record<ReportFormat, ExporterLoader> = {
  pdf: async () => (await import("./exporters/pdf-exporter")).pdfExporter,
  xlsx: async () => (await import("./exporters/xlsx-exporter")).xlsxExporter,
}

/** Metadatos para la UI, sin cargar los exporters pesados. */
export const EXPORT_FORMAT_OPTIONS: Array<{
  format: ReportFormat
  label: string
  available: boolean
}> = [
  { format: "pdf", label: "PDF", available: true },
  { format: "xlsx", label: "Excel", available: true },
]

export async function getExporter(format: ReportFormat): Promise<Exporter> {
  const loader = LOADERS[format]
  if (!loader) throw new Error(`Formato de exportación no soportado: ${format}`)
  return loader()
}
