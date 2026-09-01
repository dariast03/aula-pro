"use client"

import { countLeaves, headerDepth, type GradeNode } from "@/modules/grades/lib/tree"

import { formatScore } from "../lib/build-sheets"
import type { GradeReportModel, GradeReportModule } from "../lib/types"

const NUMBER_W = 20
const NAME_W = 150
const ROOT_TOTAL_W = 32
const FINAL_W = 46
const CAT_H = 20
const CONTENT_W = 724

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

function itemHeaderSize(leafItems: Array<{ id: number; name: string; maxScore: number }>): {
  height: number
  fontSize: number
} {
  const longest = leafItems.reduce((max, item) => Math.max(max, item.name.length), 0)
  if (longest <= 0) return { height: 52, fontSize: 7 }
  const fontSize = Math.min(7, Math.max(4.5, Math.floor(118 / (longest * 0.5))))
  const height = Math.min(120, Math.max(52, longest * 0.5 * fontSize + 14))
  return { height, fontSize }
}

interface HeaderCell {
  label: string
  colSpan: number
  rowSpan: number
  rotated: boolean
}

function buildHeader(roots: GradeNode[]): HeaderCell[][] {
  const depth = headerDepth(roots)
  const itemsRow = depth - 1
  const grid: HeaderCell[][] = Array.from({ length: depth }, () => [])
  function place(nodes: GradeNode[], level: number) {
    for (const node of nodes) {
      if (node.kind === "item") {
        grid[itemsRow].push({ label: node.name, colSpan: 1, rowSpan: 1, rotated: true })
      } else {
        const hasSub = node.children.some((child) => child.kind === "category")
        const span = Math.max(1, countLeaves(node))
        const rowSpan = hasSub ? 1 : Math.max(1, itemsRow - level + 1)
        grid[level].push({ label: node.name, colSpan: span, rowSpan, rotated: false })
        place(node.children, level + 1)
      }
    }
  }
  place(roots, 0)
  return grid
}

const CELL_BORDER: React.CSSProperties = { border: "0.5px solid #9ca3af" }

/**
 * Vista del reporte como UI (DOM real, inspeccionable con F12). NO es PDF ni
 * react-pdf: renderiza el mismo modelo con los mismos anchos/alturas que el
 * documento PDF para poder ver dónde queda cada cosa y depurar el layout.
 */
export function GradeReportUiPreview({
  model,
  simulatePdfOrigin,
}: {
  model: GradeReportModel
  /** true = reproduce el bug de react-pdf (rotación con origen arriba-izquierda). */
  simulatePdfOrigin: boolean
}) {
  return (
    <div className="flex flex-col gap-6">
      <div className="rounded-lg border bg-white p-4 text-[10px] text-foreground">
        <div className="mb-2 flex items-end gap-1">
          <span className="flex-1 text-center text-sm font-bold uppercase">
            {model.header.institutionName}
          </span>
        </div>
        <div className="mb-2 grid grid-cols-3 gap-px bg-gray-400 text-[10px]">
          <Info label="Docente" value={model.header.teacherName} />
          <Info label={model.header.subjectLabel} value={model.header.subjectName} />
          <Info label="Curso" value={model.courseName} />
          <Info label="Período" value={model.header.periodName} />
          <Info label="Nivel" value={model.header.levelName} />
        </div>
      </div>

      {model.reportType === "sheets" ? (
        <div className="flex flex-col gap-6">
          {model.modules
            .filter((module) => module.leafItems.length > 0)
            .map((module) => (
              <SheetTable key={module.id} module={module} simulatePdfOrigin={simulatePdfOrigin} />
            ))}
        </div>
      ) : model.reportType === "central" ? (
        <CentralTable model={model} />
      ) : (
        <StatsTable model={model} />
      )}
    </div>
  )
}

function Info({ label, value }: { label: string; value: string | null }) {
  return (
    <div className="flex">
      <span className="bg-gray-300 px-1.5 py-1 font-semibold">{label}</span>
      <span className="flex-1 bg-white px-1.5 py-1">{value ?? ""}</span>
    </div>
  )
}

function SheetTable({
  module,
  simulatePdfOrigin,
}: {
  module: GradeReportModule
  simulatePdfOrigin: boolean
}) {
  const leafCount = Math.max(1, module.leafItems.length)
  const itemW = clamp(
    (CONTENT_W - NUMBER_W - NAME_W - module.rootCategories.length * ROOT_TOTAL_W - FINAL_W) /
      leafCount,
    16,
    34
  )
  const itemHeader = itemHeaderSize(module.leafItems)
  const grid = buildHeader(module.roots)
  const depth = grid.length

  return (
    <div>
      <p className="mb-1 text-xs font-semibold text-blue-700">{module.name}</p>
      <div className="overflow-x-auto">
        <table className="border-collapse text-[10px]" style={{ borderSpacing: 0 }}>
          <colgroup>
            <col style={{ width: NUMBER_W }} />
            <col style={{ width: NAME_W }} />
            {module.leafItems.map((item) => (
              <col key={item.id} style={{ width: itemW }} />
            ))}
            {module.rootCategories.map((root) => (
              <col key={root.id} style={{ width: ROOT_TOTAL_W }} />
            ))}
            <col style={{ width: FINAL_W }} />
          </colgroup>
          <thead>
            {grid.map((cells, rowIndex) => (
              <tr key={rowIndex}>
                {rowIndex === 0 ? (
                  <>
                    <th rowSpan={depth} style={CELL_BORDER} className="bg-gray-100">
                      Nº
                    </th>
                    <th rowSpan={depth} style={CELL_BORDER} className="bg-gray-100">
                      APELLIDOS Y NOMBRES
                    </th>
                  </>
                ) : null}
                {cells.map((cell, index) =>
                  cell.rotated ? (
                    <th
                      key={`${rowIndex}-${index}`}
                      colSpan={cell.colSpan}
                      rowSpan={cell.rowSpan}
                      style={{ ...CELL_BORDER, height: itemHeader.height }}
                      className="bg-gray-100"
                    >
                      <span
                        className="block whitespace-nowrap"
                        style={{
                          fontSize: itemHeader.fontSize,
                          fontWeight: 600,
                          transform: "rotate(-90deg)",
                          transformOrigin: simulatePdfOrigin ? "top left" : "center",
                        }}
                      >
                        {cell.label}
                      </span>
                    </th>
                  ) : (
                    <th
                      key={`${rowIndex}-${index}`}
                      colSpan={cell.colSpan}
                      rowSpan={cell.rowSpan}
                      style={{ ...CELL_BORDER, height: CAT_H }}
                      className="bg-gray-100"
                    >
                      {cell.label}
                    </th>
                  )
                )}
                {rowIndex === 0 ? (
                  <>
                    {module.rootCategories.map((root) => (
                      <th
                        key={root.id}
                        rowSpan={depth}
                        style={CELL_BORDER}
                        className="bg-indigo-100"
                      >
                        {root.name}
                      </th>
                    ))}
                    <th rowSpan={depth} style={CELL_BORDER} className="bg-blue-100">
                      FINAL
                    </th>
                  </>
                ) : null}
              </tr>
            ))}
          </thead>
          <tbody>
            {module.rows.map((row, index) => (
              <tr key={row.enrollmentId} className={index % 2 === 1 ? "bg-gray-50" : ""}>
                <td style={CELL_BORDER} className="text-center text-gray-500">
                  {index + 1}
                </td>
                <td style={CELL_BORDER} className="px-1">
                  {row.fullName}
                </td>
                {row.leafScores.map((score, itemIndex) => (
                  <td key={itemIndex} style={CELL_BORDER} className="text-center">
                    {formatScore(score)}
                  </td>
                ))}
                {row.categoryTotals.map((total, rootIndex) => (
                  <td
                    key={rootIndex}
                    style={CELL_BORDER}
                    className="bg-indigo-50 text-center font-semibold"
                  >
                    {formatScore(total)}
                  </td>
                ))}
                <td style={CELL_BORDER} className="bg-blue-50 text-center font-semibold">
                  {formatScore(row.final)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function CentralTable({ model }: { model: GradeReportModel }) {
  const moduleCount = Math.max(1, model.modules.length)
  const moduleW = clamp((CONTENT_W - NUMBER_W - NAME_W - FINAL_W) / moduleCount, 34, 60)
  return (
    <div className="overflow-x-auto">
      <table className="border-collapse text-[10px]" style={{ borderSpacing: 0 }}>
        <colgroup>
          <col style={{ width: NUMBER_W }} />
          <col style={{ width: NAME_W }} />
          {model.modules.map((module) => (
            <col key={module.id} style={{ width: moduleW }} />
          ))}
          <col style={{ width: FINAL_W }} />
        </colgroup>
        <thead>
          <tr>
            <th style={CELL_BORDER} className="bg-gray-100">
              Nº
            </th>
            <th style={CELL_BORDER} className="bg-gray-100">
              APELLIDOS Y NOMBRES
            </th>
            {model.modules.map((module) => (
              <th key={module.id} style={CELL_BORDER} className="bg-gray-100">
                {module.name}
              </th>
            ))}
            <th style={CELL_BORDER} className="bg-blue-100">
              FINAL
            </th>
          </tr>
        </thead>
        <tbody>
          {model.central.map((row, index) => (
            <tr key={row.enrollmentId} className={index % 2 === 1 ? "bg-gray-50" : ""}>
              <td style={CELL_BORDER} className="text-center text-gray-500">
                {index + 1}
              </td>
              <td style={CELL_BORDER} className="px-1">
                {row.fullName}
              </td>
              {row.moduleTotals.map((total, moduleIndex) => (
                <td key={moduleIndex} style={CELL_BORDER} className="text-center font-semibold">
                  {total.score === null ? "—" : formatScore(total.score)}
                </td>
              ))}
              <td style={CELL_BORDER} className="bg-blue-50 text-center font-semibold">
                {row.overallScore === null ? "—" : formatScore(row.overallScore)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function StatsTable({ model }: { model: GradeReportModel }) {
  const rows = [
    ...model.modules.map((module) => ({ label: module.name, stats: module.stats })),
    { label: "GENERAL", stats: model.overallStats },
  ]
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-[10px]" style={{ borderSpacing: 0 }}>
        <thead>
          <tr>
            <th style={CELL_BORDER} className="bg-gray-100">
              Módulo
            </th>
            <th style={CELL_BORDER} className="bg-gray-100">
              Total
            </th>
            <th style={CELL_BORDER} className="bg-gray-100">
              C/Nota
            </th>
            <th style={CELL_BORDER} className="bg-gray-100">
              Varones
            </th>
            <th style={CELL_BORDER} className="bg-gray-100">
              Mujeres
            </th>
            <th style={CELL_BORDER} className="bg-gray-100">
              Aprueban
            </th>
            <th style={CELL_BORDER} className="bg-gray-100">
              Reprueban
            </th>
            <th style={CELL_BORDER} className="bg-gray-100">
              Sin nota
            </th>
            <th style={CELL_BORDER} className="bg-gray-100">
              Promedio
            </th>
            <th style={CELL_BORDER} className="bg-gray-100">
              % Aprueba
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={row.label} className={index % 2 === 1 ? "bg-gray-50" : ""}>
              <td style={CELL_BORDER} className="px-1 font-semibold">
                {row.label}
              </td>
              <td style={CELL_BORDER} className="text-center">
                {row.stats.total}
              </td>
              <td style={CELL_BORDER} className="text-center">
                {row.stats.withFinal}
              </td>
              <td style={CELL_BORDER} className="text-center">
                {row.stats.men}
              </td>
              <td style={CELL_BORDER} className="text-center">
                {row.stats.women}
              </td>
              <td style={CELL_BORDER} className="text-center">
                {row.stats.passed}
              </td>
              <td style={CELL_BORDER} className="text-center">
                {row.stats.failed}
              </td>
              <td style={CELL_BORDER} className="text-center">
                {row.stats.noGrade}
              </td>
              <td style={CELL_BORDER} className="text-center">
                {row.stats.avg === null ? "—" : formatScore(row.stats.avg)}
              </td>
              <td style={CELL_BORDER} className="text-center">
                {row.stats.passRate === null ? "—" : `${Math.round(row.stats.passRate * 100)}%`}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
