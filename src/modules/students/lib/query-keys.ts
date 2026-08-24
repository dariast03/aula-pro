const studentsRoot = ["students"] as const
const listRoot = [...studentsRoot, "list"] as const

export const studentsKeys = {
  all: studentsRoot,
  listAll: listRoot,
  list: (status: "active" | "archived" | "all", sex: Array<"M" | "F"> = []) =>
    [...listRoot, { status, sex }] as const,
}
