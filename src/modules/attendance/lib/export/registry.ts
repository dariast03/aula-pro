import type { ExportFormat, Exporter } from "./types"

type ExporterLoader = () => Promise<Exporter>

/**
 * Registro de estrategias por formato. Los loaders son lazy: el bundle
 * principal no carga @react-pdf/renderer hasta exportar de verdad, y un
 * formato nuevo se agrega registrando su loader (sin tocar la UI).
 */
const LOADERS: Record<ExportFormat, ExporterLoader> = {
  pdf: async () => (await import("./exporters/pdf-exporter")).pdfExporter,
  xlsx: async () => (await import("./exporters/xlsx-exporter")).xlsxExporter,
}

/** Metadatos para la UI, sin cargar los exporters pesados. */
export const EXPORT_FORMAT_OPTIONS: Array<{
  format: ExportFormat
  label: string
  available: boolean
}> = [
  { format: "pdf", label: "PDF", available: true },
  { format: "xlsx", label: "Excel (próximamente)", available: false },
]

export async function getExporter(format: ExportFormat): Promise<Exporter> {
  const loader = LOADERS[format]
  if (!loader) throw new Error(`Formato de exportación no soportado: ${format}`)
  return loader()
}
