import { Document, Font, Image, Page, Text, View } from "@react-pdf/renderer"

import { getPageSizeDefinition } from "@/modules/attendance/lib/export/page-sizes"
import { countLeaves, headerDepth, type GradeNode } from "@/modules/grades/lib/tree"

import { formatScore } from "../build-sheets"
import type { GradeReportModel, GradeReportModule } from "../types"
import {
  FINAL_WIDTH,
  HEADER_CATEGORY_HEIGHT,
  HEADER_COL_FRACTIONS,
  LEFT_WIDTH,
  NAME_WIDTH,
  NUMBER_WIDTH,
  ROW_HEIGHT,
  ROOT_TOTAL_WIDTH,
  getContentWidth,
  HEADER_ROW_HEIGHT,
  styles,
} from "./styles"

// Sin esto react-pdf silabea palabras cuando el ancho de la celda es menor al
// texto rotado; con esto cada palabra queda en una línea.
Font.registerHyphenationCallback((word) => [word])

interface HeaderCell {
  label: string
  width: number
  rotated: boolean
  fill?: string
}

/** Encabezado agrupado de la planilla (mismo modelo que la UI GradeSheet). */
function buildHeaderGrid(roots: GradeNode[], itemColWidth: number): HeaderCell[][] {
  const depth = headerDepth(roots)
  const itemsRow = depth - 1
  const rows: HeaderCell[][] = Array.from({ length: depth }, () => [])
  const spanWidth = (node: GradeNode) => Math.max(countLeaves(node) * itemColWidth, 1)

  function place(nodes: GradeNode[], level: number) {
    for (const node of nodes) {
      if (node.kind === "item") {
        rows[itemsRow].push({ label: node.name, width: itemColWidth, rotated: true })
      } else {
        const hasSub = node.children.some((child) => child.kind === "category")
        rows[level].push({ label: node.name, width: spanWidth(node), rotated: false })
        if (hasSub) {
          place(node.children, level + 1)
        } else {
          for (let i = level + 1; i < itemsRow; i += 1) {
            rows[i].push({ label: "", width: spanWidth(node), rotated: false })
          }
          place(node.children, level + 1)
        }
      }
    }
  }

  place(roots, 0)
  return rows
}

export interface GradeReportRenderParams {
  blob?: Blob
  /** Árbol de layout interno (para el dump DEBUG). */
  _INTERNAL__LAYOUT__DATA_?: unknown
}

export function GradeReportPdfDocument({
  model,
  onRender,
}: {
  model: GradeReportModel
  onRender?: (params: GradeReportRenderParams) => void
}) {
  return (
    <Document
      title={`Reporte de calificaciones – ${model.courseName}`}
      author="Aula Pro"
      onRender={onRender as never}
    >
      {model.reportType === "sheets" ? (
        model.modules.map((module) =>
          module.leafItems.length > 0 ? (
            <SheetPage key={module.id} model={model} module={module} />
          ) : null
        )
      ) : model.reportType === "central" ? (
        <CentralPage model={model} />
      ) : (
        <StatsPage model={model} />
      )}
    </Document>
  )
}

function InstitutionalHeader({
  model,
  moduleName,
  contentWidth,
}: {
  model: GradeReportModel
  moduleName?: string
  contentWidth: number
}) {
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
          <Text style={styles.subtitle}>REPORTE DE CALIFICACIONES</Text>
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
            label="Curso:"
            value={model.courseName}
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
            label="Módulo:"
            value={moduleName ?? "—"}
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

function SheetPage({ model, module }: { model: GradeReportModel; module: GradeReportModule }) {
  const pageSizeWidth = getPageSizeWidth(model)
  const contentWidth = getContentWidth(pageSizeWidth)
  const rootTotalsWidth = module.rootCategories.length * ROOT_TOTAL_WIDTH
  const leafCount = module.leafItems.length
  const itemColWidth = clamp(
    (contentWidth - LEFT_WIDTH - rootTotalsWidth - FINAL_WIDTH) / leafCount,
    16,
    34
  )
  const gridWidth = leafCount * itemColWidth
  const rightWidth = rootTotalsWidth + FINAL_WIDTH
  const headerRows = buildHeaderGrid(module.roots, itemColWidth)
  const itemRowIndex = headerRows.length - 1
  const itemHeader = computeItemHeaderSize(module.leafItems)
  const headerHeight = headerRows.reduce(
    (acc, _row, index) =>
      acc + (index === itemRowIndex ? itemHeader.height : HEADER_CATEGORY_HEIGHT),
    0
  )

  return (
    <Page size={pageSize(model)} style={styles.page}>
      <View fixed>
        <InstitutionalHeader model={model} moduleName={module.name} contentWidth={contentWidth} />
        <View style={[styles.table, { flexDirection: "row" }]}>
          <View style={[styles.cell, { width: LEFT_WIDTH, height: headerHeight }]}>
            <Text style={styles.leftHeaderText}>Nº / APELLIDOS Y NOMBRES</Text>
          </View>
          <View style={{ width: gridWidth }}>
            {headerRows.map((cells, rowIndex) => (
              <View
                key={rowIndex}
                style={[
                  styles.row,
                  {
                    height: rowIndex === itemRowIndex ? itemHeader.height : HEADER_CATEGORY_HEIGHT,
                  },
                ]}
              >
                {cells.map((cell, index) => (
                  <View
                    key={`${rowIndex}-${index}`}
                    style={[styles.cell, styles.headerCell, { width: cell.width }]}
                  >
                    {cell.rotated ? (
                      <Text style={[styles.rotatedText, { fontSize: itemHeader.fontSize }]}>
                        {cell.label}
                      </Text>
                    ) : (
                      <Text style={styles.headerText}>{cell.label}</Text>
                    )}
                  </View>
                ))}
              </View>
            ))}
          </View>
          <View style={[styles.row, styles.cell, { width: rightWidth, height: headerHeight }]}>
            {module.rootCategories.map((root) => (
              <View
                key={root.id}
                style={[styles.cell, styles.totalCell, { width: ROOT_TOTAL_WIDTH, height: "100%" }]}
              >
                <Text style={[styles.rotatedText, { color: "#4338ca" }]}>{root.name}</Text>
              </View>
            ))}
            <View style={[styles.cell, styles.finalCell, { width: FINAL_WIDTH, height: "100%" }]}>
              <Text style={[styles.rotatedText, { color: "#1d4ed8" }]}>FINAL</Text>
            </View>
          </View>
        </View>
      </View>

      {module.rows.map((row, index) => (
        <View
          key={row.enrollmentId}
          style={[
            styles.row,
            { height: ROW_HEIGHT },
            index % 2 === 1 ? styles.rowStriped : undefined,
          ]}
        >
          <View style={[styles.cell, styles.numberCell, { width: NUMBER_WIDTH }]}>
            <Text style={styles.numberText}>{index + 1}</Text>
          </View>
          <View style={[styles.cell, styles.nameCell, { width: NAME_WIDTH }]}>
            <Text style={styles.nameText}>{row.fullName}</Text>
          </View>
          {row.leafScores.map((score, itemIndex) => (
            <View key={itemIndex} style={[styles.cell, { width: itemColWidth }]}>
              <Text style={styles.scoreText}>{formatScore(score)}</Text>
            </View>
          ))}
          {row.categoryTotals.map((total, rootIndex) => (
            <View
              key={rootIndex}
              style={[styles.cell, styles.totalCell, { width: ROOT_TOTAL_WIDTH }]}
            >
              <Text style={styles.totalText}>{formatScore(total)}</Text>
            </View>
          ))}
          <View style={[styles.cell, styles.finalCell, { width: FINAL_WIDTH }]}>
            <Text style={styles.finalText}>{formatScore(row.final)}</Text>
          </View>
        </View>
      ))}
    </Page>
  )
}

function CentralPage({ model }: { model: GradeReportModel }) {
  const pageSizeWidth = getPageSizeWidth(model)
  const contentWidth = getContentWidth(pageSizeWidth)
  const moduleCount = model.modules.length || 1
  const moduleColWidth = Math.max(36, (contentWidth - LEFT_WIDTH - FINAL_WIDTH) / moduleCount)
  const headerHeight = HEADER_ROW_HEIGHT

  return (
    <Page size={pageSize(model)} style={styles.page}>
      <View fixed>
        <InstitutionalHeader model={model} contentWidth={contentWidth} />
        <View style={[styles.table, { flexDirection: "row" }]}>
          <View style={[styles.cell, { width: LEFT_WIDTH, height: headerHeight }]}>
            <Text style={styles.leftHeaderText}>Nº / APELLIDOS Y NOMBRES</Text>
          </View>
          {model.modules.map((module) => (
            <View
              key={module.id}
              style={[styles.cell, styles.headerCell, { width: moduleColWidth }]}
            >
              <Text style={styles.headerText}>{module.name}</Text>
            </View>
          ))}
          <View style={[styles.cell, styles.finalCell, { width: FINAL_WIDTH }]}>
            <Text style={[styles.headerText, { color: "#1d4ed8" }]}>FINAL</Text>
          </View>
        </View>
      </View>

      {model.central.map((row, index) => (
        <View
          key={row.enrollmentId}
          style={[
            styles.row,
            { height: ROW_HEIGHT },
            index % 2 === 1 ? styles.rowStriped : undefined,
          ]}
        >
          <View style={[styles.cell, styles.numberCell, { width: NUMBER_WIDTH }]}>
            <Text style={styles.numberText}>{index + 1}</Text>
          </View>
          <View style={[styles.cell, styles.nameCell, { width: NAME_WIDTH }]}>
            <Text style={styles.nameText}>{row.fullName}</Text>
          </View>
          {row.moduleTotals.map((total, moduleIndex) => (
            <View
              key={moduleIndex}
              style={[styles.cell, styles.totalCell, { width: moduleColWidth }]}
            >
              <Text style={styles.totalText}>
                {total.score === null ? "—" : formatScore(total.score)}
              </Text>
            </View>
          ))}
          <View style={[styles.cell, styles.finalCell, { width: FINAL_WIDTH }]}>
            <Text style={styles.finalText}>
              {row.overallScore === null ? "—" : formatScore(row.overallScore)}
            </Text>
          </View>
        </View>
      ))}
    </Page>
  )
}

function StatsPage({ model }: { model: GradeReportModel }) {
  const pageSizeWidth = getPageSizeWidth(model)
  const contentWidth = getContentWidth(pageSizeWidth)
  const colWidth = contentWidth / 10

  const rows: Array<{ label: string; stats: ReturnType<typeof toRow> }> = [
    ...model.modules.map((module) => ({ label: module.name, stats: toRow(module.stats) })),
    { label: "GENERAL", stats: toRow(model.overallStats) },
  ]

  return (
    <Page size={pageSize(model)} style={styles.page}>
      <InstitutionalHeader model={model} contentWidth={contentWidth} />

      <Text style={styles.sectionTitle}>Estadísticas del curso</Text>

      <View style={styles.table}>
        <View style={[styles.row, { backgroundColor: "#e5e7eb" }]}>
          <StatCell width={colWidth} header label="Módulo" />
          <StatCell width={colWidth} header label="Total" />
          <StatCell width={colWidth} header label="C/Nota" />
          <StatCell width={colWidth} header label="Varones" />
          <StatCell width={colWidth} header label="Mujeres" />
          <StatCell width={colWidth} header label="Aprueban" />
          <StatCell width={colWidth} header label="Reprueban" />
          <StatCell width={colWidth} header label="Sin nota" />
          <StatCell width={colWidth} header label="Promedio" />
          <StatCell width={colWidth} header label="% Aprueba" />
        </View>
        {rows.map((row, index) => (
          <View
            key={row.label}
            style={[styles.row, index % 2 === 1 ? styles.rowStriped : undefined]}
          >
            <StatCell width={colWidth} label={row.label} />
            <StatCell width={colWidth} value={String(row.stats.total)} />
            <StatCell width={colWidth} value={String(row.stats.withFinal)} />
            <StatCell width={colWidth} value={String(row.stats.men)} />
            <StatCell width={colWidth} value={String(row.stats.women)} />
            <StatCell width={colWidth} value={String(row.stats.passed)} />
            <StatCell width={colWidth} value={String(row.stats.failed)} />
            <StatCell width={colWidth} value={String(row.stats.noGrade)} />
            <StatCell
              width={colWidth}
              value={row.stats.avg === null ? "—" : formatScore(row.stats.avg)}
            />
            <StatCell
              width={colWidth}
              value={row.stats.passRate === null ? "—" : `${Math.round(row.stats.passRate * 100)}%`}
            />
          </View>
        ))}
      </View>

      <Text style={styles.sectionTitle}>Distribución por módulo</Text>
      <View style={styles.table}>
        <View style={[styles.row, { backgroundColor: "#e5e7eb" }]}>
          <StatCell width={colWidth * 2} header label="Módulo" />
          <StatCell width={colWidth * 2} header label="Matriculados" />
          <StatCell width={colWidth * 2} header label="Varones" />
          <StatCell width={colWidth * 2} header label="Mujeres" />
          <StatCell width={colWidth * 2} header label="Promedio" />
        </View>
        {rows.map((row, index) => (
          <View
            key={row.label}
            style={[styles.row, index % 2 === 1 ? styles.rowStriped : undefined]}
          >
            <StatCell width={colWidth * 2} label={row.label} />
            <StatCell width={colWidth * 2} value={String(row.stats.total)} />
            <StatCell width={colWidth * 2} value={String(row.stats.men)} />
            <StatCell width={colWidth * 2} value={String(row.stats.women)} />
            <StatCell
              width={colWidth * 2}
              value={row.stats.avg === null ? "—" : formatScore(row.stats.avg)}
            />
          </View>
        ))}
      </View>
    </Page>
  )
}

function StatCell({
  width,
  label,
  value,
  header,
}: {
  width: number
  label?: string
  value?: string
  header?: boolean
}) {
  return (
    <View style={[styles.cell, header ? styles.headerCell : undefined, { width, height: 18 }]}>
      <Text style={header ? styles.headerText : label ? styles.statLabel : styles.statValue}>
        {label ?? value ?? ""}
      </Text>
    </View>
  )
}

function toRow(stats: GradeReportModel["overallStats"]) {
  return stats
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

/** Altura y fuente de la fila de indicadores: la etiqueta rotada más larga debe
 * entrar en la celda para que quede centrada (react-pdf centra la caja previa a
 * la rotación; si la etiqueta excede la altura, se desplaza hacia arriba). */
function computeItemHeaderSize(leafItems: Array<{ id: number; name: string; maxScore: number }>): {
  height: number
  fontSize: number
} {
  const longest = leafItems.reduce((max, item) => Math.max(max, item.name.length), 0)
  if (longest <= 0) return { height: 52, fontSize: 7 }
  // Ancho aprox. de la etiqueta rotada ≈ 0.5 · fontSize · chars. Apuntamos a ~118pt.
  const fontSize = Math.min(7, Math.max(4.5, Math.floor(118 / (longest * 0.5))))
  const height = Math.min(120, Math.max(52, longest * 0.5 * fontSize + 14))
  return { height, fontSize }
}

function getPageSizeWidth(model: GradeReportModel): number {
  return getPageSizeDefinition(model.pageSize).width
}

function pageSize(model: GradeReportModel) {
  const def = getPageSizeDefinition(model.pageSize)
  return { width: def.width, height: def.height }
}
