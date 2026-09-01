import { gradeKey } from "./types"
import type { GradeCategoryRow, GradeItemRow } from "./types"

export type GradeNode =
  | { kind: "item"; id: number; name: string; maxScore: number }
  | {
      kind: "category"
      id: number
      name: string
      maxScore: number
      method: "AVERAGE" | "SUM"
      children: GradeNode[]
    }

function sortByOrder<T extends { order: number }>(rows: T[]): T[] {
  return [...rows].sort((a, b) => a.order - b.order)
}

/** Construye el árbol de categorías/ítems a partir de las filas planas. */
export function buildTree(categories: GradeCategoryRow[], items: GradeItemRow[]): GradeNode[] {
  const catMap = new Map<number, Extract<GradeNode, { kind: "category" }>>()
  for (const c of categories) {
    catMap.set(c.id, {
      kind: "category",
      id: c.id,
      name: c.name,
      maxScore: c.maxScore,
      method: c.aggregationMethod,
      children: [],
    })
  }

  for (const c of sortByOrder(categories)) {
    const node = catMap.get(c.id)
    if (!node) continue
    const subCats = sortByOrder(categories.filter((x) => x.parentCategoryId === c.id)).map((x) =>
      catMap.get(x.id)!
    )
    const subItems: GradeNode[] = sortByOrder(items.filter((x) => x.gradeCategoryId === c.id)).map(
      (x) => ({ kind: "item", id: x.id, name: x.name, maxScore: x.maxScore })
    )
    node.children = [...subCats, ...subItems]
  }

  return sortByOrder(categories.filter((c) => c.parentCategoryId === null)).map((c) =>
    catMap.get(c.id)!
  )
}

/** Número de columnas hoja (ítems) bajo un nodo. */
export function countLeaves(node: GradeNode): number {
  if (node.kind === "item") return 1
  return node.children.reduce((acc, child) => acc + countLeaves(child), 0)
}

/** Profundidad máxima del árbol (cantidad de filas del encabezado agrupado). */
export function headerDepth(nodes: GradeNode[]): number {
  let max = 0
  for (const node of nodes) {
    const depth = node.kind === "item" ? 1 : 1 + headerDepth(node.children)
    if (depth > max) max = depth
  }
  return max
}

export interface ScoreResult {
  categoryScores: Map<number, number | null>
  leafScores: Map<number, number | null>
}

/**
 * Calcula el puntaje de cada categoría e ítem para un estudiante.
 * - ítem: su nota directa (o null si no calificado).
 * - SUM: suma de los puntajes de los hijos (null cuenta como 0).
 * - AVERAGE: media de los hijos no nulos.
 */
export function computeScores(
  roots: GradeNode[],
  records: Record<string, number | null>,
  enrollmentId: number
): ScoreResult {
  const categoryScores = new Map<number, number | null>()
  const leafScores = new Map<number, number | null>()

  function walk(node: GradeNode): { score: number | null; max: number } {
    if (node.kind === "item") {
      const raw = records[gradeKey(enrollmentId, node.id)]
      const score = raw === undefined ? null : raw
      leafScores.set(node.id, score)
      return { score, max: node.maxScore }
    }

    const results = node.children.map(walk)
    const totalMax = results.reduce((acc, r) => acc + r.max, 0)
    const nonNull = results.filter((r) => r.score !== null) as Array<{
      score: number
      max: number
    }>

    let score: number | null
    if (nonNull.length === 0) {
      score = null
    } else if (node.method === "SUM") {
      score = results.reduce((acc, r) => acc + (r.score ?? 0), 0)
    } else {
      score = nonNull.reduce((acc, r) => acc + r.score, 0) / nonNull.length
    }

    categoryScores.set(node.id, score)
    return { score, max: totalMax }
  }

  for (const root of roots) walk(root)
  return { categoryScores, leafScores }
}

/** Nota final del curso: suma de las categorías raíz (sobre su máximo). */
export function computeFinal(
  roots: GradeNode[],
  categoryScores: Map<number, number | null>
): { score: number | null; max: number } {
  let sum = 0
  let max = 0
  let any = false
  for (const root of roots) {
    max += root.maxScore
    const s = categoryScores.get(root.id)
    if (s !== null && s !== undefined) {
      sum += s
      any = true
    }
  }
  return { score: any ? sum : null, max }
}
