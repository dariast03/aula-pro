import { and, asc, eq, gte, inArray, lte } from "drizzle-orm"

import { runDb } from "@/lib/db/run-db"
import {
  appSettings,
  attendanceRecords,
  courseCategories,
  courses,
  enrollments,
  students,
} from "@/lib/db/schema"
import { compareStudentNames } from "@/modules/students/lib/name"

import { recordKey } from "./calendar"
import type {
  AttendanceDelete,
  AttendanceMonthData,
  AttendanceUpsert,
  CalendarSettings,
} from "./types"

/**
 * Jerarquía de la categoría del curso para el encabezado del PDF:
 * - categoría raíz → es un área (subjectLabel "Área", sin nivel).
 * - categoría hija → su padre es la asignatura y ella es el nivel.
 */
export interface CourseCategoryInfo {
  name: string
  parentName: string | null
}

export async function getCourseCategoryInfo(courseId: number): Promise<CourseCategoryInfo | null> {
  return runDb(async (db) => {
    const courseRows = await db
      .select({ courseCategoryId: courses.courseCategoryId })
      .from(courses)
      .where(eq(courses.id, courseId))
      .limit(1)

    const categoryId = courseRows[0]?.courseCategoryId
    if (!categoryId) return null

    const categoryRows = await db
      .select({ name: courseCategories.name, parentCategoryId: courseCategories.parentCategoryId })
      .from(courseCategories)
      .where(eq(courseCategories.id, categoryId))
      .limit(1)

    const category = categoryRows[0]
    if (!category) return null

    if (category.parentCategoryId === null) {
      return { name: category.name, parentName: null }
    }

    const parentRows = await db
      .select({ name: courseCategories.name })
      .from(courseCategories)
      .where(eq(courseCategories.id, category.parentCategoryId))
      .limit(1)

    return { name: category.name, parentName: parentRows[0]?.name ?? null }
  })
}

/**
 * Planilla mensual: matrícula del curso + registros del mes. Single-table
 * queries con merge en JS (el plugin libsql pisa columnas duplicadas en joins).
 */
export async function listAttendanceMonth(
  courseId: number,
  fromIso: string,
  toIso: string
): Promise<AttendanceMonthData> {
  return runDb(async (db) => {
    const enrollmentRows = await db
      .select({ enrollmentId: enrollments.id, studentId: enrollments.studentId })
      .from(enrollments)
      .where(eq(enrollments.courseId, courseId))
      .orderBy(asc(enrollments.id))

    if (enrollmentRows.length === 0) return { roster: [], records: {} }

    const studentRows = await db
      .select({
        id: students.id,
        firstName: students.firstName,
        lastName: students.lastName,
        motherLastName: students.motherLastName,
      })
      .from(students)
      .where(
        inArray(
          students.id,
          enrollmentRows.map((e) => e.studentId)
        )
      )

    const recordRows = await db
      .select({
        enrollmentId: attendanceRecords.enrollmentId,
        date: attendanceRecords.date,
        attendanceStatusId: attendanceRecords.attendanceStatusId,
      })
      .from(attendanceRecords)
      .where(
        and(
          inArray(
            attendanceRecords.enrollmentId,
            enrollmentRows.map((e) => e.enrollmentId)
          ),
          gte(attendanceRecords.date, fromIso),
          lte(attendanceRecords.date, toIso)
        )
      )

    const studentMap = new Map(studentRows.map((s) => [s.id, s]))
    const roster = enrollmentRows
      .map((e) => {
        const student = studentMap.get(e.studentId)
        if (!student) return null
        return {
          enrollmentId: e.enrollmentId,
          firstName: student.firstName,
          lastName: student.lastName,
          motherLastName: student.motherLastName,
        }
      })
      .filter((row) => row !== null)
      .sort(compareStudentNames)

    const records: AttendanceMonthData["records"] = {}
    for (const row of recordRows) {
      records[recordKey(row.enrollmentId, row.date)] = row.attendanceStatusId
    }

    return { roster, records }
  })
}

/** Guarda el lote del botón Guardar: upserts + borrados (celda vaciada). */
export async function saveAttendanceMonth(input: {
  upserts: AttendanceUpsert[]
  deletes: AttendanceDelete[]
}): Promise<void> {
  await runDb(async (db) => {
    for (const upsert of input.upserts) {
      await db
        .insert(attendanceRecords)
        .values({
          enrollmentId: upsert.enrollmentId,
          date: upsert.date,
          attendanceStatusId: upsert.attendanceStatusId,
        })
        .onConflictDoUpdate({
          target: [attendanceRecords.enrollmentId, attendanceRecords.date],
          set: { attendanceStatusId: upsert.attendanceStatusId },
        })
    }

    for (const remove of input.deletes) {
      await db
        .delete(attendanceRecords)
        .where(
          and(
            eq(attendanceRecords.enrollmentId, remove.enrollmentId),
            eq(attendanceRecords.date, remove.date)
          )
        )
    }
  })
}

const CALENDAR_SETTINGS_KEY = "calendar_settings"

const DEFAULT_CALENDAR_SETTINGS: CalendarSettings = { showWeekends: false }

function parseCalendarSettings(raw: string | null | undefined): CalendarSettings {
  if (!raw) return DEFAULT_CALENDAR_SETTINGS
  try {
    const parsed: unknown = JSON.parse(raw)
    if (parsed && typeof parsed === "object" && "showWeekends" in parsed) {
      return { showWeekends: (parsed as { showWeekends: unknown }).showWeekends === true }
    }
  } catch {
    // valor corrupto → default
  }
  return DEFAULT_CALENDAR_SETTINGS
}

export async function getCalendarSettings(): Promise<CalendarSettings> {
  return runDb(async (db) => {
    const rows = await db
      .select({ value: appSettings.value })
      .from(appSettings)
      .where(eq(appSettings.key, CALENDAR_SETTINGS_KEY))
      .limit(1)
    return parseCalendarSettings(rows[0]?.value)
  })
}

export async function saveCalendarSettings(settings: CalendarSettings): Promise<void> {
  await runDb(async (db) => {
    await db
      .insert(appSettings)
      .values({ key: CALENDAR_SETTINGS_KEY, value: JSON.stringify(settings) })
      .onConflictDoUpdate({
        target: appSettings.key,
        set: { value: JSON.stringify(settings) },
      })
  })
}
