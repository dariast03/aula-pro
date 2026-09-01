const gradesRoot = ["grades"] as const

export const gradeKeys = {
  all: gradesRoot,
  sheet: (moduleId: number) => [...gradesRoot, "sheet", moduleId] as const,
}
