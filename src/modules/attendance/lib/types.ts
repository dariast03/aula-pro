export interface CalendarStatusOption {
  id: number
  name: string
  /** Inicial corta que se muestra/escribe en las celdas (ej. "P", "F"). */
  shortName: string
  color: string | null
}

export interface AttendanceRosterRow {
  enrollmentId: number
  firstName: string
  lastName: string
  motherLastName: string | null
}

/** `${enrollmentId}|${date}` → attendanceStatusId. */
export type AttendanceMonthRecords = Record<string, number>

export interface AttendanceMonthData {
  roster: AttendanceRosterRow[]
  records: AttendanceMonthRecords
}

export interface AttendanceUpsert {
  enrollmentId: number
  date: string
  attendanceStatusId: number
}

export interface AttendanceDelete {
  enrollmentId: number
  date: string
}

export interface CalendarSettings {
  /** Mostrar sábados y domingos como columnas. Default: false. */
  showWeekends: boolean
}
