const subjectsRoot = ["subjects"] as const
const categoriesRoot = [...subjectsRoot, "categories"] as const

export const subjectsKeys = {
  all: subjectsRoot,
  categoriesAll: categoriesRoot,
  categories: (status: "active" | "archived" | "all", parentId: number | null) =>
    [...categoriesRoot, { status, parentId }] as const,
}
