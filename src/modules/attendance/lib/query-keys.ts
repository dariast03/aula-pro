const attendanceRoot = ["attendance"] as const

export const attendanceKeys = {
  all: attendanceRoot,
  month: (courseId: number, from: string, to: string) =>
    [...attendanceRoot, "month", courseId, { from, to }] as const,
  settings: [...attendanceRoot, "settings"] as const,
}
