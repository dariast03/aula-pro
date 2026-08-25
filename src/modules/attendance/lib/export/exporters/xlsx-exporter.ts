import type { Exporter } from "../types"

/**
 * Placeholder de Excel. El formato aparece en la UI como "próximamente"
 * (available: false); la implementación real usará hucre sobre el mismo
 * AttendanceSheetModel.
 */
export const xlsxExporter: Exporter = {
  format: "xlsx",
  label: "Excel",
  available: false,
  async build() {
    throw new Error("La exportación a Excel estará disponible próximamente")
  },
}
