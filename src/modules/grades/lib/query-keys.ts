const gradesRoot = ["grades"] as const

export const gradeKeys = {
  all: gradesRoot,
  sheet: (courseId: number) => [...gradesRoot, "sheet", courseId] as const,
}
