export interface CourseRow {
  id: number
  name: string
  courseCategoryId: number | null
  courseCategoryName: string | null
  periodId: number
  periodName: string
  enrolledCount: number
  deletedAt: string | null
  createdAt: string
}

export interface CourseInput {
  name: string
  courseCategoryId: number | null
  periodId: number
}

export interface EnrollmentRow {
  enrollmentId: number
  studentId: number
  firstName: string
  lastName: string
  motherLastName: string | null
  documentNumber: string | null
  sex: string | null
  statusId: number
  statusName: string
}

export interface AvailableStudentRow {
  id: number
  firstName: string
  lastName: string
  motherLastName: string | null
  documentNumber: string | null
}

export interface CatalogOption {
  id: number
  name: string
}

export interface AttendanceEntryRow {
  enrollmentId: number
  firstName: string
  lastName: string
  motherLastName: string | null
  /** null = aún sin marcar para esa fecha. */
  statusId: number | null
}

export interface SaveAttendanceEntry {
  enrollmentId: number
  attendanceStatusId: number
}

export interface AttendanceHistoryGroup {
  date: string
  total: number
  counts: Array<{ statusName: string; count: number }>
}
