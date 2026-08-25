import { Document, Font, Image, Page, Text, View } from "@react-pdf/renderer"
import { format } from "date-fns"
import { es } from "date-fns/locale"

import { foregroundFor } from "@/modules/subjects/lib/color"

import { isWeekend, monthKey } from "../../calendar"
import { getPageSizeDefinition } from "../page-sizes"
import type { AttendanceExportModel, AttendanceSheetModel } from "../types"
import {
  DATES_HEIGHT,
  HEADER_COL_FRACTIONS,
  INITIALS_HEIGHT,
  LEFT_WIDTH,
  NAME_WIDTH,
  NUMBER_WIDTH,
  ROW_HEIGHT,
  TOTAL_WIDTH,
  WEEKS_HEIGHT,
  getContentWidth,
  styles,
} from "./styles"

// Sin esto react-pdf silabea palabras ("Re-/traso") cuando el ancho de la
// celda es menor al texto rotado; con esto cada palabra queda en una línea.
Font.registerHyphenationCallback((word) => [word])

/** Documento PDF: una página (o más, con encabezado fijo) por mes exportado. */
export function AttendancePdfDocument({ model }: { model: AttendanceExportModel }) {
  return (
    <Document title={`Control de asistencia – ${model.courseName}`} author="Aula Pro">
      {model.sheets.map((sheet) => (
        <AttendanceSheetPage key={monthKey(sheet.month)} sheet={sheet} model={model} />
      ))}
    </Document>
  )
}

function AttendanceSheetPage({
  sheet,
  model,
}: {
  sheet: AttendanceSheetModel
  model: AttendanceExportModel
}) {
  const pageSize = getPageSizeDefinition(model.pageSize)
  const contentWidth = getContentWidth(pageSize.width)
  const dayWidth =
    (contentWidth - LEFT_WIDTH - sheet.statuses.length * TOTAL_WIDTH) / sheet.days.length

  return (
    <Page size={{ width: pageSize.width, height: pageSize.height }} style={styles.page}>
      <View fixed>
        <DocumentHeader sheet={sheet} model={model} contentWidth={contentWidth} />
        <View style={styles.table}>
          <TableHeader sheet={sheet} dayWidth={dayWidth} />
        </View>
      </View>

      {sheet.roster.map((row, index) => (
        <SheetRow
          key={row.enrollmentId}
          row={row}
          index={index}
          sheet={sheet}
          dayWidth={dayWidth}
        />
      ))}
    </Page>
  )
}

function DocumentHeader({
  sheet,
  model,
  contentWidth,
}: {
  sheet: AttendanceSheetModel
  model: AttendanceExportModel
  contentWidth: number
}) {
  const monthName = format(new Date(sheet.month.year, sheet.month.month - 1, 1), "MMMM", {
    locale: es,
  }).toLocaleUpperCase("es")

  return (
    <View>
      <View style={styles.titleRow}>
        <View style={styles.titleSide}>
          {model.header.logoDataUrl ? (
            <Image style={styles.logo} src={model.header.logoDataUrl} />
          ) : null}
        </View>
        <View style={styles.titleCenter}>
          <Text style={styles.institution}>{model.header.institutionName}</Text>
          <Text style={styles.subtitle}>CONTROL DE ASISTENCIA</Text>
        </View>
        <View style={styles.titleSide} />
      </View>

      <View style={styles.infoTable}>
        <View style={styles.infoRow}>
          <InfoGroup
            width={contentWidth * HEADER_COL_FRACTIONS[0]}
            label="Docente:"
            value={model.header.teacherName}
          />
          <InfoGroup
            width={contentWidth * HEADER_COL_FRACTIONS[1]}
            label={`${model.header.subjectLabel}:`}
            value={model.header.subjectName}
          />
          <InfoGroup
            width={contentWidth * HEADER_COL_FRACTIONS[2]}
            label="Mes:"
            value={monthName}
          />
        </View>
        <View style={styles.infoRow}>
          <InfoGroup
            width={contentWidth * HEADER_COL_FRACTIONS[0]}
            label="Período:"
            value={model.header.periodName}
          />
          <InfoGroup
            width={contentWidth * HEADER_COL_FRACTIONS[1]}
            label="Nivel:"
            value={model.header.levelName}
          />
          <InfoGroup
            width={contentWidth * HEADER_COL_FRACTIONS[2]}
            label="Año:"
            value={String(sheet.month.year)}
          />
        </View>
      </View>
    </View>
  )
}

function InfoGroup({
  width,
  label,
  value,
}: {
  width: number
  label: string
  value: string | null
}) {
  return (
    <View style={[styles.infoGroup, { width }]}>
      <View style={styles.infoLabel}>
        <Text style={styles.infoLabelText}>{label}</Text>
      </View>
      <View style={styles.infoValue}>
        <Text style={styles.infoValueText}>{value ?? ""}</Text>
      </View>
    </View>
  )
}

function TableHeader({ sheet, dayWidth }: { sheet: AttendanceSheetModel; dayWidth: number }) {
  return (
    <View style={styles.headerRow}>
      <View style={[styles.leftHeader, { width: LEFT_WIDTH }]}>
        <View style={[styles.cell, styles.numberCell, { width: NUMBER_WIDTH }]}>
          <Text style={styles.leftHeaderText}>Nº</Text>
        </View>
        <View style={[styles.cell, styles.nameCell, { width: NAME_WIDTH }]}>
          <Text style={styles.leftHeaderText}>APELLIDOS Y NOMBRES</Text>
        </View>
      </View>

      <View style={styles.headerRight}>
        <View style={[styles.headerLine, { height: WEEKS_HEIGHT }]}>
          {sheet.weekSpans.map((span, index) => (
            <View
              key={`week-${index}`}
              style={[styles.cell, styles.weekCell, { width: span * dayWidth }]}
            >
              <Text style={styles.weekText}>{index + 1}</Text>
            </View>
          ))}
          <View
            style={[styles.cell, styles.weekCell, { width: sheet.statuses.length * TOTAL_WIDTH }]}
          >
            <Text style={styles.weekText}>MOTIVO</Text>
          </View>
        </View>

        <View style={[styles.headerLine, { height: DATES_HEIGHT }]}>
          {sheet.days.map((day, index) => (
            <View key={`date-${index}`} style={[styles.cell, styles.dateCell, { width: dayWidth }]}>
              <Text style={styles.rotatedText}>{formatDayHeader(day)}</Text>
            </View>
          ))}
          {sheet.statuses.map((status) => (
            <View
              key={`status-${status.id}`}
              style={[
                styles.cell,
                { width: TOTAL_WIDTH, backgroundColor: status.color ?? "#ffffff" },
              ]}
            >
              <Text style={[styles.rotatedStatusText, { color: foregroundFor(status.color) }]}>
                {status.name}
              </Text>
            </View>
          ))}
        </View>

        <View style={[styles.headerLine, { height: INITIALS_HEIGHT }]}>
          {sheet.dayInitials.map((initial, index) => {
            const weekend = isWeekend(sheet.days[index])
            return (
              <View
                key={`initial-${index}`}
                style={[
                  styles.cell,
                  styles.initialCell,
                  ...(weekend ? [styles.weekendCell] : []),
                  { width: dayWidth },
                ]}
              >
                <Text style={[styles.initialText, ...(weekend ? [styles.weekendText] : [])]}>
                  {initial}
                </Text>
              </View>
            )
          })}
          {sheet.statuses.map((status) => (
            <View
              key={`short-${status.id}`}
              style={[
                styles.cell,
                { width: TOTAL_WIDTH, backgroundColor: status.color ?? "#ffffff" },
              ]}
            >
              <Text style={[styles.initialText, { color: foregroundFor(status.color) }]}>
                {status.shortName}
              </Text>
            </View>
          ))}
        </View>
      </View>
    </View>
  )
}

function SheetRow({
  row,
  index,
  sheet,
  dayWidth,
}: {
  row: AttendanceSheetModel["roster"][number]
  index: number
  sheet: AttendanceSheetModel
  dayWidth: number
}) {
  const statusById = new Map(sheet.statuses.map((status) => [status.id, status]))
  const striped = index % 2 === 1

  return (
    <View style={[styles.row, ...(striped ? [styles.rowStriped] : []), { height: ROW_HEIGHT }]}>
      <View
        style={[
          styles.cell,
          styles.numberCell,
          ...(striped ? [styles.rowStriped] : []),
          { width: NUMBER_WIDTH },
        ]}
      >
        <Text style={styles.numberText}>{index + 1}</Text>
      </View>
      <View
        style={[
          styles.cell,
          styles.nameCell,
          ...(striped ? [styles.rowStriped] : []),
          { width: NAME_WIDTH },
        ]}
      >
        <Text style={styles.nameText}>{row.fullName}</Text>
      </View>

      {row.marks.map((statusId, dayIndex) => {
        const status = statusId === null ? undefined : statusById.get(statusId)
        return (
          <View
            key={`mark-${dayIndex}`}
            style={[styles.cell, ...(striped ? [styles.rowStriped] : []), { width: dayWidth }]}
          >
            {status ? (
              <Text style={[styles.markText, { color: status.color ?? "#111827" }]}>
                {status.shortName}
              </Text>
            ) : null}
          </View>
        )
      })}

      {row.totals.map((count, statusIndex) => {
        const status = sheet.statuses[statusIndex]
        // Con "imprimir sin valores" los totales llegan en 0 → celda vacía.
        return (
          <View
            key={`total-${statusIndex}`}
            style={[styles.cell, ...(striped ? [styles.rowStriped] : []), { width: TOTAL_WIDTH }]}
          >
            {count > 0 && status ? (
              <Text style={[styles.totalText, { color: status.color ?? "#111827" }]}>{count}</Text>
            ) : null}
          </View>
        )
      })}
    </View>
  )
}

function formatDayHeader(date: Date): string {
  return `${date.getDate()}/${date.getMonth() + 1}/${date.getFullYear()}`
}
