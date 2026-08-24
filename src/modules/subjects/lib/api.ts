import { and, asc, eq, isNotNull, isNull } from "drizzle-orm"

import { runDb } from "@/lib/db/run-db"
import { courseCategories, tenants } from "@/lib/db/schema"

import { normalizeColor } from "./color"
import type { CategoryInput, CategoryRow } from "./types"

async function requireTenantId(): Promise<number> {
  return runDb(async (db) => {
    const rows = await db.select({ id: tenants.id }).from(tenants).limit(1)
    const tenant = rows[0]
    if (!tenant) {
      throw new Error("no hay una institución configurada todavía")
    }
    return tenant.id
  })
}

export type CategoryStatusFilter = "active" | "archived" | "all"

export interface ListCategoriesOptions {
  status: CategoryStatusFilter
  /** null = áreas raíz; number = hijas de esa categoría. */
  parentId: number | null
}

export async function listCategories(options: ListCategoriesOptions): Promise<CategoryRow[]> {
  return runDb(async (db) => {
    const tenantId = await requireTenantId()

    const archivedCondition =
      options.status === "active"
        ? isNull(courseCategories.deletedAt)
        : options.status === "archived"
          ? isNotNull(courseCategories.deletedAt)
          : undefined

    const parentCondition =
      options.parentId === null
        ? isNull(courseCategories.parentCategoryId)
        : eq(courseCategories.parentCategoryId, options.parentId)

    const conditions = [eq(courseCategories.tenantId, tenantId), parentCondition]
    if (archivedCondition) conditions.push(archivedCondition)

    const rows = await db
      .select({
        id: courseCategories.id,
        name: courseCategories.name,
        parentCategoryId: courseCategories.parentCategoryId,
        color: courseCategories.color,
        deletedAt: courseCategories.deletedAt,
        createdAt: courseCategories.createdAt,
      })
      .from(courseCategories)
      .where(and(...conditions))
      .orderBy(asc(courseCategories.name))

    // Solo la tabla raíz muestra la columna de niveles con los nombres de
    // sus categorías hijas activas, separados por coma.
    if (options.parentId !== null)
      return rows.map((row) => ({ ...row, levels: [] as CategoryRow["levels"] }))

    const activeChildren = await db
      .select({
        id: courseCategories.id,
        parentCategoryId: courseCategories.parentCategoryId,
        name: courseCategories.name,
        color: courseCategories.color,
      })
      .from(courseCategories)
      .where(
        and(
          eq(courseCategories.tenantId, tenantId),
          isNull(courseCategories.deletedAt),
          isNotNull(courseCategories.parentCategoryId)
        )
      )

    const levelsByParent = new Map<
      number,
      Array<{ id: number; name: string; color: string | null }>
    >()
    for (const child of activeChildren) {
      const parentId = child.parentCategoryId as number
      const levels = levelsByParent.get(parentId) ?? []
      levels.push({ id: child.id, name: child.name, color: child.color })
      levelsByParent.set(parentId, levels)
    }

    return rows.map((row) => ({
      ...row,
      levels: levelsByParent.get(row.id) ?? [],
    }))
  })
}

export async function getCategory(id: number): Promise<CategoryRow | null> {
  return runDb(async (db) => {
    const rows = await db
      .select({
        id: courseCategories.id,
        name: courseCategories.name,
        parentCategoryId: courseCategories.parentCategoryId,
        color: courseCategories.color,
        deletedAt: courseCategories.deletedAt,
        createdAt: courseCategories.createdAt,
      })
      .from(courseCategories)
      .where(eq(courseCategories.id, id))
      .limit(1)
    const row = rows[0]
    return row ? { ...row, levels: [] } : null
  })
}

export async function createCategory(input: CategoryInput): Promise<void> {
  await runDb(async (db) => {
    const tenantId = await requireTenantId()
    await db.insert(courseCategories).values({
      tenantId,
      name: input.name.trim(),
      parentCategoryId: input.parentCategoryId,
      color: normalizeColor(input.color),
    })
  })
}

export interface UpdateCategoryInput extends CategoryInput {
  id: number
}

export async function updateCategory(input: UpdateCategoryInput): Promise<void> {
  await runDb(async (db) => {
    await db
      .update(courseCategories)
      .set({
        name: input.name.trim(),
        parentCategoryId: input.parentCategoryId,
        color: normalizeColor(input.color),
      })
      .where(eq(courseCategories.id, input.id))
  })
}

export async function setCategoryDeleted(id: number, deleted: boolean): Promise<void> {
  await runDb(async (db) => {
    await db
      .update(courseCategories)
      .set({ deletedAt: deleted ? new Date().toISOString() : null })
      .where(eq(courseCategories.id, id))
  })
}
