import { useMemo, type ReactNode } from "react"

import {
  computeFinal,
  computeScores,
  countLeaves,
  headerDepth,
  type GradeNode,
} from "../../lib/tree"
import { gradeKey } from "../../lib/types"
import type { GradeRecords, GradeRosterRow } from "../../lib/types"
import { GradeCell } from "./grade-cell"

interface GradeSheetProps {
  roots: GradeNode[]
  roster: GradeRosterRow[]
  /** Notas base (persistidas). */
  records: GradeRecords
  /** Borrador sin guardar: `${enrollmentId}|${gradeItemId}` → score | null. */
  edits: Record<string, number | null>
  onEditCell: (enrollmentId: number, gradeItemId: number, value: number | null) => void
}

function flattenLeaves(nodes: GradeNode[]): Array<{ id: number; name: string; maxScore: number }> {
  const out: Array<{ id: number; name: string; maxScore: number }> = []
  for (const node of nodes) {
    if (node.kind === "item") out.push({ id: node.id, name: node.name, maxScore: node.maxScore })
    else out.push(...flattenLeaves(node.children))
  }
  return out
}

function methodLabel(method: "AVERAGE" | "SUM"): string {
  return method === "SUM" ? "" : ""
}

function formatScore(score: number | null): string {
  if (score === null || score === undefined) return "—"
  return Number.isInteger(score) ? String(score) : score.toFixed(1)
}

function fullName(row: GradeRosterRow): string {
  return `${row.lastName} ${row.motherLastName ?? ""} ${row.firstName}`.trim()
}

function rotatedHeader(
  key: string,
  label: string,
  className: string,
  rowSpan: number,
  widthClass: string
) {
  return (
    <th key={key} rowSpan={rowSpan} className={`${widthClass} border-b border-l bg-primary/10 p-0`}>
      <div className="flex h-full w-full items-end justify-center pb-1.5">
        <span
          className={`rotate-180 text-[10px] font-semibold whitespace-nowrap [writing-mode:vertical-rl] ${className}`}
        >
          {label}
        </span>
      </div>
    </th>
  )
}

export function GradeSheet({ roots, roster, records, edits, onEditCell }: GradeSheetProps) {
  const leafColumns = useMemo(() => flattenLeaves(roots), [roots])
  const categoryRoots = useMemo(
    () => roots.filter((r): r is Extract<GradeNode, { kind: "category" }> => r.kind === "category"),
    [roots]
  )
  const mergedRecords = useMemo<Record<string, number | null>>(
    () => ({ ...records, ...edits }),
    [records, edits]
  )

  const depthCount = headerDepth(categoryRoots)
  const itemsRow = depthCount - 1

  const headerRows: ReactNode[][] = useMemo(() => {
    const grid: ReactNode[][] = Array.from({ length: depthCount }, () => [])

    // Columna fija de nombres (ocupa todas las filas del encabezado).
    grid[0].push(
      <th
        key="roster"
        rowSpan={depthCount}
        className="sticky left-0 z-30 w-64 border-r border-b bg-background px-2 py-1 text-left text-[10px] font-semibold tracking-wide text-muted-foreground uppercase"
      >
        Apellidos y nombres
      </th>
    )

    // Encabezado agrupado multi-nivel: las categorías con hijos van en su
    // fila; las categorías hoja se extienden hasta la fila de indicadores.
    function place(nodes: GradeNode[], depth: number) {
      for (const node of nodes) {
        if (node.kind === "item") {
          grid[itemsRow].push(
            <th
              key={`i-${node.id}`}
              scope="col"
              aria-label={node.name}
              style={{ width: 44, minWidth: 44, maxWidth: 44 }}
              className="h-28 border-r border-b bg-muted/30 p-0"
            >
              <div className="flex h-full w-full items-end justify-center pb-1.5">
                <span className="rotate-180 text-[10px] font-medium wrap-break-word [writing-mode:vertical-rl]">
                  {node.name} /{node.maxScore}
                </span>
              </div>
            </th>
          )
        } else {
          const hasSub = node.children.some((c) => c.kind === "category")
          const rowSpan = hasSub ? 1 : itemsRow - depth
          grid[depth].push(
            <th
              key={`c-${node.id}`}
              colSpan={countLeaves(node)}
              rowSpan={rowSpan}
              scope="col"
              aria-label={node.name}
              className="border-r border-b bg-muted/60 px-2 py-1 text-center align-middle text-xs font-semibold"
            >
              <div className="whitespace-nowrap">{node.name}</div>
              <div className="text-[10px] font-normal text-muted-foreground">
                {methodLabel(node.method)} · {node.maxScore}
              </div>
            </th>
          )
          place(node.children, depth + 1)
        }
      }
    }
    place(categoryRoots, 0)

    // Totales por categoría raíz + nota final (rotados).
    for (const root of categoryRoots) {
      grid[0].push(
        rotatedHeader(
          `s-${root.id}`,
          `${root.name} /${root.maxScore}`,
          "text-muted-foreground",
          depthCount,
          "w-12"
        )
      )
    }
    grid[0].push(rotatedHeader("final", "Nota final", "text-primary", depthCount, "w-16"))

    return grid
  }, [categoryRoots, depthCount, itemsRow])

  return (
    <div className="overflow-auto rounded-md border">
      <table className="w-full table-fixed border-collapse">
        <colgroup>
          <col style={{ width: 256 }} />
          {leafColumns.map((it) => (
            <col key={it.id} style={{ width: 44 }} />
          ))}
          {categoryRoots.map((r) => (
            <col key={`s-${r.id}`} style={{ width: 48 }} />
          ))}
          <col style={{ width: 64 }} />
        </colgroup>
        <thead>
          {headerRows.map((cells, i) => (
            <tr key={i}>{cells}</tr>
          ))}
        </thead>
        <tbody>
          {roster.map((row) => {
            const { categoryScores } = computeScores(roots, mergedRecords, row.enrollmentId)
            const finalRes = computeFinal(roots, categoryScores)
            return (
              <tr key={row.enrollmentId} className="border-b last:border-0 hover:bg-muted/30">
                <td className="sticky left-0 z-10 w-64 border-r bg-background px-2 py-1 text-sm font-medium whitespace-nowrap">
                  {fullName(row)}
                </td>
                {leafColumns.map((item) => {
                  const key = gradeKey(row.enrollmentId, item.id)
                  const value = mergedRecords[key] ?? null
                  return (
                    <td
                      key={item.id}
                      style={{ width: 44, minWidth: 44, maxWidth: 44 }}
                      className="border-r p-0"
                    >
                      <GradeCell
                        value={value}
                        maxScore={item.maxScore}
                        onChange={(v) => onEditCell(row.enrollmentId, item.id, v)}
                      />
                    </td>
                  )
                })}
                {categoryRoots.map((root) => (
                  <td
                    key={`s-${root.id}`}
                    style={{ width: 48, minWidth: 48, maxWidth: 48 }}
                    className="border-l bg-primary/5 px-2 py-1 text-center align-bottom text-base font-medium tabular-nums"
                  >
                    {formatScore(categoryScores.get(root.id) ?? null)}
                  </td>
                ))}
                <td
                  style={{ width: 64, minWidth: 64, maxWidth: 64 }}
                  className="border-l bg-primary/10 px-2 py-1 text-center align-bottom text-base font-bold tabular-nums"
                >
                  {formatScore(finalRes.score)}
                  <span className="text-[10px] font-normal text-muted-foreground">
                    /{finalRes.max}
                  </span>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
