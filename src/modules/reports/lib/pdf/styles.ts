import { StyleSheet } from "@react-pdf/renderer"

import { PAGE_PADDING, getContentWidth } from "@/modules/attendance/lib/export/pdf/styles"

export { PAGE_PADDING, getContentWidth }

export const NUMBER_WIDTH = 20
export const NAME_WIDTH = 150
export const LEFT_WIDTH = NUMBER_WIDTH + NAME_WIDTH
export const ROOT_TOTAL_WIDTH = 32
export const FINAL_WIDTH = 46
export const ROW_HEIGHT = 15
/** Altura de las filas de categorías (HETERO, SABER, HACER…): texto horizontal, poco alto. */
export const HEADER_CATEGORY_HEIGHT = 20
/** Altura base de la fila de indicadores (texto rotado). Se ajusta por etiqueta. */
export const HEADER_ROW_HEIGHT = 36
export const BORDER_COLOR = "#9ca3af"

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
  titleRow: { flexDirection: "row", alignItems: "center", marginBottom: 6 },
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
  infoTable: { borderWidth: 0.75, borderColor: "#374151", marginBottom: 8 },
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

  // ── Tabla general ────────────────────────────────────────────────────────
  table: { borderTopWidth: 0.5, borderLeftWidth: 0.5, borderColor: BORDER_COLOR },
  cell: {
    borderRightWidth: 0.5,
    borderBottomWidth: 0.5,
    borderColor: BORDER_COLOR,
    alignItems: "center",
    justifyContent: "center",
  },
  row: { flexDirection: "row" },
  rowStriped: { backgroundColor: "#f9fafb" },
  leftHeaderText: { fontSize: 7, fontFamily: "Helvetica-Bold", textAlign: "center" },
  headerCell: { backgroundColor: "#e5e7eb" },
  headerText: { fontSize: 6.5, fontFamily: "Helvetica-Bold", textAlign: "center" },
  rotatedText: {
    fontSize: 6.5,
    fontFamily: "Helvetica-Bold",
    color: "#374151",
    transform: "rotate(-90deg)",
  },
  numberCell: { backgroundColor: "#ffffff" },
  numberText: { fontSize: 6.5, color: "#6b7280" },
  nameCell: { backgroundColor: "#ffffff", paddingHorizontal: 3, alignItems: "flex-start" },
  nameText: { fontSize: 7, textAlign: "left" },
  scoreText: { fontSize: 7, textAlign: "center" },
  totalCell: { backgroundColor: "#eef2ff" },
  totalText: { fontSize: 7, fontFamily: "Helvetica-Bold", textAlign: "center" },
  finalCell: { backgroundColor: "#dbeafe" },
  finalText: { fontSize: 7.5, fontFamily: "Helvetica-Bold", textAlign: "center" },
  sectionTitle: {
    fontSize: 10,
    fontFamily: "Helvetica-Bold",
    textTransform: "uppercase",
    color: "#1f2937",
    marginTop: 8,
    marginBottom: 4,
  },
  moduleTitle: {
    fontSize: 9,
    fontFamily: "Helvetica-Bold",
    color: "#1d4ed8",
    marginBottom: 3,
  },
  statLabel: {
    fontSize: 7.5,
    fontFamily: "Helvetica-Bold",
    textAlign: "left",
    paddingHorizontal: 4,
  },
  statValue: { fontSize: 7.5, textAlign: "center" },
  statHighlight: { fontSize: 7.5, fontFamily: "Helvetica-Bold", textAlign: "center" },
})
