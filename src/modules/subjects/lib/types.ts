export interface CategoryRow {
  id: number
  name: string
  parentCategoryId: number | null
  color: string | null
  deletedAt: string | null
  createdAt: string
  /** Categorías hijas activas (solo en listados raíz). */
  levels: Array<{ id: number; name: string; color: string | null }>
}

export interface CategoryInput {
  name: string
  parentCategoryId: number | null
  color: string | null
}
