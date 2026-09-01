const coursesRoot = ["courses"] as const
const listRoot = [...coursesRoot, "list"] as const
const enrollmentStatusesRoot = [...coursesRoot, "enrollment-statuses"] as const

export const coursesKeys = {
  all: coursesRoot,
  listAll: listRoot,
  list: (status: "active" | "archived" | "all", periodId: number) =>
    [...listRoot, { status, periodId }] as const,
  course: (id: number) => [...coursesRoot, "detail", id] as const,
  enrollments: (courseId: number) => [...coursesRoot, "enrollments", courseId] as const,
  availableStudents: (courseId: number) =>
    [...coursesRoot, "available-students", courseId] as const,
  enrollmentStatuses: enrollmentStatusesRoot,
  defaultEnrollmentStatus: [...enrollmentStatusesRoot, "default"] as const,
  attendanceStatuses: [...coursesRoot, "attendance-statuses"] as const,
  /** Prefijo de todas las entradas diarias del curso (para invalidar desde otros módulos). */
  attendanceCourseRoot: (courseId: number) => [...coursesRoot, "attendance", courseId] as const,
  attendanceEntries: (courseId: number, date: string) =>
    [...coursesRoot, "attendance", courseId, { date }] as const,
  attendanceHistory: (courseId: number) =>
    [...coursesRoot, "attendance-history", courseId] as const,
  modules: (courseId: number) => [...coursesRoot, "modules", courseId] as const,
  gradeStructure: (moduleId: number) => [...coursesRoot, "grade-structure", moduleId] as const,
}
