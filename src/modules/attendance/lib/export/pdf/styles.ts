import { StyleSheet } from "@react-pdf/renderer"

/**
 * Planilla horizontal. Anchos en puntos PDF (1 pt = 1/72"). El ancho útil se
 * calcula por tamaño de hoja: getContentWidth(pageWidth).
 */
export const PAGE_PADDING = 34
export const NUMBER_WIDTH = 20
export const NAME_WIDTH = 148
export const LEFT_WIDTH = NUMBER_WIDTH + NAME_WIDTH
export const TOTAL_WIDTH = 20
export const ROW_HEIGHT = 15
export const WEEKS_HEIGHT = 14
export const DATES_HEIGHT = 52
export const INITIALS_HEIGHT = 13

export const BORDER_COLOR = "#9ca3af"

export function getContentWidth(pageWidth: number): number {
  return pageWidth - PAGE_PADDING * 2
}

/** Columnas del encabezado institucional (fracciones del ancho útil). */
export const HEADER_COL_FRACTIONS = [0.4, 0.35, 0.25] as const
export const INFO_ROW_HEIGHT = 18
export const INFO_LABEL_WIDTH = 54
export const LOGO_SIZE = 44

export const styles = StyleSheet.create({
  page: {
    paddingTop: PAGE_PADDING,
    paddingHorizontal: PAGE_PADDING,
    paddingBottom: 24,
    fontSize: 7,
    fontFamily: "Helvetica",
    color: "#111827",
  },

  // ── Encabezado institucional ────────────────────────────────────────────
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 6,
  },
  titleSide: { width: LOGO_SIZE },
  logo: { width: LOGO_SIZE, height: LOGO_SIZE, objectFit: "contain" },
  titleCenter: { flex: 1, alignItems: "center" },
  institution: {
    fontSize: 14,
    fontFamily: "Helvetica-Bold",
    textTransform: "uppercase",
    marginBottom: 2,
  },
  subtitle: { fontSize: 10, letterSpacing: 1.2, color: "#374151" },
  infoTable: {
    borderWidth: 0.75,
    borderColor: "#374151",
    marginBottom: 8,
  },
  infoRow: { flexDirection: "row", height: INFO_ROW_HEIGHT },
  infoGroup: { flexDirection: "row", height: "100%" },
  infoLabel: {
    width: INFO_LABEL_WIDTH,
    height: "100%",
    backgroundColor: "#d1d5db",
    borderRightWidth: 0.75,
    borderColor: "#374151",
    alignItems: "center",
    justifyContent: "center",
  },
  infoLabelText: { fontSize: 7.5, fontFamily: "Helvetica-Bold" },
  infoValue: {
    flex: 1,
    height: "100%",
    borderRightWidth: 0.75,
    borderColor: "#374151",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 4,
  },
  infoValueText: { fontSize: 7.5 },

  // ── Planilla ─────────────────────────────────────────────────────────────
  table: {
    borderTopWidth: 0.5,
    borderLeftWidth: 0.5,
    borderColor: BORDER_COLOR,
  },
  headerRow: { flexDirection: "row" },
  leftHeader: { flexDirection: "row", height: WEEKS_HEIGHT + DATES_HEIGHT + INITIALS_HEIGHT },
  headerRight: { flexDirection: "column" },
  headerLine: { flexDirection: "row" },
  cell: {
    borderRightWidth: 0.5,
    borderBottomWidth: 0.5,
    borderColor: BORDER_COLOR,
    alignItems: "center",
    justifyContent: "center",
  },
  leftHeaderText: { fontSize: 7, fontFamily: "Helvetica-Bold", textAlign: "center" },
  numberCell: { backgroundColor: "#ffffff" },
  nameCell: { backgroundColor: "#ffffff", paddingHorizontal: 3, alignItems: "flex-start" },
  weekCell: { backgroundColor: "#dc2626" },
  weekText: { fontSize: 6, fontFamily: "Helvetica-Bold", color: "#ffffff" },
  dateCell: { backgroundColor: "#ffffff" },
  // Texto rotado: estilo MÍNIMO (solo fontSize + rotate). El hijo es centrado
  // por la celda (alignItems/justifyContent) y react-pdf rota alrededor del
  // centro. NO agregar width/lineHeight/textAlign/position: cualquier cosa de
  // esas rompe el render del texto (verificado empíricamente).
  rotatedText: {
    fontSize: 7.5,
    fontFamily: "Helvetica-Bold",
    color: "#374151",
    transform: "rotate(-90deg)",
  },
  rotatedStatusText: {
    fontSize: 7.5,
    fontFamily: "Helvetica-Bold",
    transform: "rotate(-90deg)",
  },
  initialCell: { backgroundColor: "#dbeafe" },
  initialText: { fontSize: 6.5, fontFamily: "Helvetica-Bold", color: "#1d4ed8" },
  weekendCell: { backgroundColor: "#f3f4f6" },
  weekendText: { color: "#6b7280" },
  row: { flexDirection: "row" },
  rowStriped: { backgroundColor: "#f9fafb" },
  numberText: { fontSize: 6.5, color: "#6b7280" },
  nameText: { fontSize: 7, textAlign: "left" },
  markText: { fontSize: 7, fontFamily: "Helvetica-Bold" },
  totalText: { fontSize: 7, fontFamily: "Helvetica-Bold" },
})
