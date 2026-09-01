import { and, asc, desc, eq, inArray, isNotNull, isNull, notInArray } from "drizzle-orm"

import { runDb } from "@/lib/db/run-db"
import {
  attendanceRecords,
  attendanceStatuses,
  courseCategories,
  courses,
  enrollmentStatuses,
  enrollments,
  gradeCategories,
  gradeItems,
  grades,
  modules,
  periods,
  students,
  tenants,
} from "@/lib/db/schema"
import { compareStudentNames } from "@/modules/students/lib/name"

import type {
  AttendanceEntryRow,
  AttendanceHistoryGroup,
  AvailableStudentRow,
  CourseInput,
  CourseRow,
  EnrollmentRow,
  SaveAttendanceEntry,
} from "./types"

async function requireTenantId(): Promise<number> {
  return runDb(async (db) => {
    const rows = await db.select({ id: tenants.id }).from(tenants).limit(1)
    const tenant = rows[0]
    if (!tenant) throw new Error("no hay una institución configurada todavía")
    return tenant.id
  })
}

export type CourseStatusFilter = "active" | "archived" | "all"

export interface ListCoursesOptions {
  status: CourseStatusFilter
  periodId: number
}

/**
 * sqlite-proxy + tauri-plugin-libsql NO soporta joins con columnas del mismo
 * nombre en distintas tablas (el IndexMap del plugin pisa las claves). Todas
 * las queries de este módulo son single-table y el merge se hace en JS.
 */
export async function listCourses(options: ListCoursesOptions): Promise<CourseRow[]> {
  return runDb(async (db) => {
    const tenantId = await requireTenantId()

    const archivedCondition =
      options.status === "active"
        ? isNull(courses.deletedAt)
        : options.status === "archived"
          ? isNotNull(courses.deletedAt)
          : undefined

    const conditions = [eq(courses.tenantId, tenantId), eq(courses.periodId, options.periodId)]
    if (archivedCondition) conditions.push(archivedCondition)

    const courseRows = await db
      .select({
        id: courses.id,
        name: courses.name,
        courseCategoryId: courses.courseCategoryId,
        periodId: courses.periodId,
        deletedAt: courses.deletedAt,
        createdAt: courses.createdAt,
      })
      .from(courses)
      .where(and(...conditions))
      .orderBy(desc(courses.createdAt))

    const categoryRows = await db
      .select({ id: courseCategories.id, name: courseCategories.name })
      .from(courseCategories)
      .where(eq(courseCategories.tenantId, tenantId))

    const periodRows = await db
      .select({ id: periods.id, name: periods.name })
      .from(periods)
      .where(eq(periods.tenantId, tenantId))

    const enrollmentRows = await db
      .select({ courseId: enrollments.courseId })
      .from(enrollments)
      .where(
        inArray(enrollments.courseId, courseRows.length > 0 ? courseRows.map((c) => c.id) : [-1])
      )

    const categoryMap = new Map(categoryRows.map((c) => [c.id, c.name]))
    const periodMap = new Map(periodRows.map((p) => [p.id, p.name]))
    const countMap = new Map<number, number>()
    for (const e of enrollmentRows) {
      countMap.set(e.courseId, (countMap.get(e.courseId) ?? 0) + 1)
    }

    return courseRows.map((course) => ({
      ...course,
      courseCategoryName:
        course.courseCategoryId !== null
          ? (categoryMap.get(course.courseCategoryId) ?? null)
          : null,
      periodName: periodMap.get(course.periodId) ?? "",
      enrolledCount: countMap.get(course.id) ?? 0,
    }))
  })
}

export async function getCourse(id: number): Promise<CourseRow | null> {
  return runDb(async (db) => {
    const courseRows = await db
      .select({
        id: courses.id,
        name: courses.name,
        courseCategoryId: courses.courseCategoryId,
        periodId: courses.periodId,
        deletedAt: courses.deletedAt,
        createdAt: courses.createdAt,
      })
      .from(courses)
      .where(eq(courses.id, id))
      .limit(1)

    const course = courseRows[0]
    if (!course) return null

    const categoryRows = course.courseCategoryId
      ? await db
          .select({ id: courseCategories.id, name: courseCategories.name })
          .from(courseCategories)
          .where(eq(courseCategories.id, course.courseCategoryId))
          .limit(1)
      : []

    const periodRows = await db
      .select({ id: periods.id, name: periods.name })
      .from(periods)
      .where(eq(periods.id, course.periodId))
      .limit(1)

    const enrolledRows = await db
      .select({ id: enrollments.id })
      .from(enrollments)
      .where(eq(enrollments.courseId, course.id))

    return {
      ...course,
      courseCategoryName: categoryRows[0]?.name ?? null,
      periodName: periodRows[0]?.name ?? null,
      enrolledCount: enrolledRows.length,
    }
  })
}

export async function createCourse(input: CourseInput): Promise<number> {
  return runDb(async (db) => {
    const tenantId = await requireTenantId()
    const inserted = await db
      .insert(courses)
      .values({
        tenantId,
        name: input.name.trim(),
        courseCategoryId: input.courseCategoryId,
        periodId: input.periodId,
      })
      .returning({ id: courses.id })
    const id = inserted[0]?.id
    if (id === undefined) throw new Error("no se pudo crear el curso")
    return id
  })
}

export interface UpdateCourseInput extends CourseInput {
  id: number
}

export async function updateCourse(input: UpdateCourseInput): Promise<void> {
  await runDb(async (db) => {
    await db
      .update(courses)
      .set({
        name: input.name.trim(),
        courseCategoryId: input.courseCategoryId,
        periodId: input.periodId,
      })
      .where(eq(courses.id, input.id))
  })
}

export async function setCourseDeleted(id: number, deleted: boolean): Promise<void> {
  await runDb(async (db) => {
    await db
      .update(courses)
      .set({ deletedAt: deleted ? new Date().toISOString() : null })
      .where(eq(courses.id, id))
  })
}

export interface ListEnrollmentsOptions {
  /** Vacío o ausente = todos los estados de inscripción. */
  statuses?: string[]
}

export async function listEnrollments(
  courseId: number,
  options: ListEnrollmentsOptions = {}
): Promise<EnrollmentRow[]> {
  return runDb(async (db) => {
    const enrollmentRows = await db
      .select({
        enrollmentId: enrollments.id,
        studentId: enrollments.studentId,
        enrollmentStatusId: enrollments.enrollmentStatusId,
      })
      .from(enrollments)
      .where(eq(enrollments.courseId, courseId))
      .orderBy(asc(enrollments.id))

    if (enrollmentRows.length === 0) return []

    const studentIds = [...new Set(enrollmentRows.map((e) => e.studentId))]
    const statusIds = [...new Set(enrollmentRows.map((e) => e.enrollmentStatusId))]

    const studentRows = await db
      .select({
        id: students.id,
        firstName: students.firstName,
        lastName: students.lastName,
        motherLastName: students.motherLastName,
        documentNumber: students.documentNumber,
        sex: students.sex,
      })
      .from(students)
      .where(inArray(students.id, studentIds))

    const statusRows = await db
      .select({ id: enrollmentStatuses.id, name: enrollmentStatuses.name })
      .from(enrollmentStatuses)
      .where(inArray(enrollmentStatuses.id, statusIds))

    const studentMap = new Map(studentRows.map((s) => [s.id, s]))
    const statusMap = new Map(statusRows.map((s) => [s.id, s.name]))

    const result: EnrollmentRow[] = []
    for (const e of enrollmentRows) {
      const student = studentMap.get(e.studentId)
      if (!student) continue
      if (options.statuses && options.statuses.length > 0) {
        const statusName = statusMap.get(e.enrollmentStatusId) ?? ""
        if (!options.statuses.includes(statusName)) continue
      }
      result.push({
        enrollmentId: e.enrollmentId,
        studentId: e.studentId,
        firstName: student.firstName,
        lastName: student.lastName,
        motherLastName: student.motherLastName,
        documentNumber: student.documentNumber,
        sex: student.sex,
        statusId: e.enrollmentStatusId,
        statusName: statusMap.get(e.enrollmentStatusId) ?? "",
      })
    }

    result.sort(compareStudentNames)
    return result
  })
}

export async function listAvailableStudents(courseId: number): Promise<AvailableStudentRow[]> {
  return runDb(async (db) => {
    const enrolledIds = db
      .select({ studentId: enrollments.studentId })
      .from(enrollments)
      .where(eq(enrollments.courseId, courseId))

    return db
      .select({
        id: students.id,
        firstName: students.firstName,
        lastName: students.lastName,
        motherLastName: students.motherLastName,
        documentNumber: students.documentNumber,
      })
      .from(students)
      .where(and(isNull(students.deletedAt), notInArray(students.id, enrolledIds)))
      .orderBy(asc(students.lastName), asc(students.motherLastName), asc(students.firstName))
  })
}

export async function addStudentsToCourse(
  courseId: number,
  studentIds: number[],
  enrollmentStatusId: number
): Promise<void> {
  await runDb(async (db) => {
    await db
      .insert(enrollments)
      .values(studentIds.map((studentId) => ({ courseId, studentId, enrollmentStatusId })))
      .onConflictDoNothing({ target: [enrollments.studentId, enrollments.courseId] })
  })
}

export async function listEnrollmentStatuses(): Promise<Array<{ id: number; name: string }>> {
  return runDb(async (db) => {
    const tenantId = await requireTenantId()
    return db
      .select({ id: enrollmentStatuses.id, name: enrollmentStatuses.name })
      .from(enrollmentStatuses)
      .where(eq(enrollmentStatuses.tenantId, tenantId))
      .orderBy(asc(enrollmentStatuses.name))
  })
}

export async function getDefaultEnrollmentStatusId(): Promise<number | null> {
  return runDb(async (db) => {
    const tenantId = await requireTenantId()
    const rows = await db
      .select({ id: enrollmentStatuses.id })
      .from(enrollmentStatuses)
      .where(and(eq(enrollmentStatuses.tenantId, tenantId), eq(enrollmentStatuses.name, "Activo")))
      .limit(1)
    return rows[0]?.id ?? null
  })
}

export async function listAttendanceStatuses(): Promise<
  Array<{
    id: number
    name: string
    shortName: string | null
    color: string | null
    sortOrder: number
  }>
> {
  return runDb(async (db) => {
    const tenantId = await requireTenantId()
    return db
      .select({
        id: attendanceStatuses.id,
        name: attendanceStatuses.name,
        shortName: attendanceStatuses.shortName,
        color: attendanceStatuses.color,
        sortOrder: attendanceStatuses.sortOrder,
      })
      .from(attendanceStatuses)
      .where(eq(attendanceStatuses.tenantId, tenantId))
      .orderBy(asc(attendanceStatuses.sortOrder), asc(attendanceStatuses.id))
  })
}

export async function createAttendanceStatus(input: {
  name: string
  shortName: string | null
  color: string | null
}): Promise<number> {
  return runDb(async (db) => {
    const tenantId = await requireTenantId()
    const maxRows = await db
      .select({ maxOrder: attendanceStatuses.sortOrder })
      .from(attendanceStatuses)
      .where(eq(attendanceStatuses.tenantId, tenantId))
      .orderBy(desc(attendanceStatuses.sortOrder))
      .limit(1)
    const nextOrder = (maxRows[0]?.maxOrder ?? -1) + 1
    const inserted = await db
      .insert(attendanceStatuses)
      .values({
        tenantId,
        name: input.name.trim(),
        shortName: input.shortName?.trim() || null,
        color: input.color ?? null,
        sortOrder: nextOrder,
      })
      .returning({ id: attendanceStatuses.id })
    const id = inserted[0]?.id
    if (id === undefined) throw new Error("no se pudo crear el estado")
    return id
  })
}

export async function updateAttendanceStatus(
  id: number,
  input: { name: string; shortName: string | null; color: string | null }
): Promise<void> {
  await runDb(async (db) => {
    const tenantId = await requireTenantId()
    await db
      .update(attendanceStatuses)
      .set({
        name: input.name.trim(),
        shortName: input.shortName?.trim() || null,
        color: input.color ?? null,
      })
      .where(and(eq(attendanceStatuses.id, id), eq(attendanceStatuses.tenantId, tenantId)))
  })
}

export async function deleteAttendanceStatus(id: number): Promise<void> {
  await runDb(async (db) => {
    const tenantId = await requireTenantId()
    await db
      .delete(attendanceStatuses)
      .where(and(eq(attendanceStatuses.id, id), eq(attendanceStatuses.tenantId, tenantId)))
  })
}

export async function reorderAttendanceStatuses(orderedIds: number[]): Promise<void> {
  await runDb(async (db) => {
    const tenantId = await requireTenantId()
    for (let index = 0; index < orderedIds.length; index += 1) {
      const statusId = orderedIds[index]
      if (statusId === undefined) continue
      await db
        .update(attendanceStatuses)
        .set({ sortOrder: index })
        .where(and(eq(attendanceStatuses.id, statusId), eq(attendanceStatuses.tenantId, tenantId)))
    }
  })
}

export async function listAttendanceEntries(
  courseId: number,
  date: string
): Promise<AttendanceEntryRow[]> {
  return runDb(async (db) => {
    const enrollmentRows = await db
      .select({
        enrollmentId: enrollments.id,
        studentId: enrollments.studentId,
      })
      .from(enrollments)
      .where(eq(enrollments.courseId, courseId))
      .orderBy(asc(enrollments.id))

    if (enrollmentRows.length === 0) return []

    const studentIds = enrollmentRows.map((e) => e.studentId)
    const studentRows = await db
      .select({
        id: students.id,
        firstName: students.firstName,
        lastName: students.lastName,
        motherLastName: students.motherLastName,
      })
      .from(students)
      .where(inArray(students.id, studentIds))

    const recordRows = await db
      .select({
        enrollmentId: attendanceRecords.enrollmentId,
        attendanceStatusId: attendanceRecords.attendanceStatusId,
      })
      .from(attendanceRecords)
      .where(
        and(
          inArray(
            attendanceRecords.enrollmentId,
            enrollmentRows.map((e) => e.enrollmentId)
          ),
          eq(attendanceRecords.date, date)
        )
      )

    const studentMap = new Map(studentRows.map((s) => [s.id, s]))
    const recordMap = new Map(recordRows.map((r) => [r.enrollmentId, r.attendanceStatusId]))

    const result: AttendanceEntryRow[] = []
    for (const e of enrollmentRows) {
      const student = studentMap.get(e.studentId)
      if (!student) continue
      result.push({
        enrollmentId: e.enrollmentId,
        firstName: student.firstName,
        lastName: student.lastName,
        motherLastName: student.motherLastName,
        statusId: recordMap.get(e.enrollmentId) ?? null,
      })
    }

    result.sort(compareStudentNames)
    return result
  })
}

export async function saveAttendance(date: string, entries: SaveAttendanceEntry[]): Promise<void> {
  await runDb(async (db) => {
    for (const entry of entries) {
      await db
        .insert(attendanceRecords)
        .values({
          enrollmentId: entry.enrollmentId,
          date,
          attendanceStatusId: entry.attendanceStatusId,
        })
        .onConflictDoUpdate({
          target: [attendanceRecords.enrollmentId, attendanceRecords.date],
          set: { attendanceStatusId: entry.attendanceStatusId },
        })
    }
  })
}

export async function listAttendanceHistory(courseId: number): Promise<AttendanceHistoryGroup[]> {
  return runDb(async (db) => {
    const recordRows = await db
      .select({
        date: attendanceRecords.date,
        attendanceStatusId: attendanceRecords.attendanceStatusId,
      })
      .from(attendanceRecords)
      .innerJoin(enrollments, eq(attendanceRecords.enrollmentId, enrollments.id))
      .where(eq(enrollments.courseId, courseId))
      .orderBy(desc(attendanceRecords.date))

    if (recordRows.length === 0) return []

    const statusIds = [...new Set(recordRows.map((r) => r.attendanceStatusId))]
    const statusRows = await db
      .select({ id: attendanceStatuses.id, name: attendanceStatuses.name })
      .from(attendanceStatuses)
      .where(inArray(attendanceStatuses.id, statusIds))

    const statusMap = new Map(statusRows.map((s) => [s.id, s.name]))

    const byDate = new Map<string, AttendanceHistoryGroup>()
    for (const row of recordRows) {
      let group = byDate.get(row.date)
      if (!group) {
        group = { date: row.date, total: 0, counts: [] }
        byDate.set(row.date, group)
      }
      group.total += 1
      const statusName = statusMap.get(row.attendanceStatusId) ?? "?"
      const existing = group.counts.find((c) => c.statusName === statusName)
      if (existing) existing.count += 1
      else group.counts.push({ statusName, count: 1 })
    }
    return [...byDate.values()]
  })
}

/** Opciones de área para pickers: todas las activas de la institución, cualquier nivel. */
export async function listAreaOptions(): Promise<Array<{ id: number; name: string }>> {
  return runDb(async (db) => {
    const tenantId = await requireTenantId()
    return db
      .select({ id: courseCategories.id, name: courseCategories.name })
      .from(courseCategories)
      .where(and(eq(courseCategories.tenantId, tenantId), isNull(courseCategories.deletedAt)))
      .orderBy(asc(courseCategories.name))
  })
}

/** Áreas activas planas (id/name/parent) para construir árboles en UI. */
export interface ActiveAreaRow {
  id: number
  name: string
  parentCategoryId: number | null
}

export async function listActiveAreas(): Promise<ActiveAreaRow[]> {
  return runDb(async (db) => {
    const tenantId = await requireTenantId()
    return db
      .select({
        id: courseCategories.id,
        name: courseCategories.name,
        parentCategoryId: courseCategories.parentCategoryId,
      })
      .from(courseCategories)
      .where(and(eq(courseCategories.tenantId, tenantId), isNull(courseCategories.deletedAt)))
      .orderBy(asc(courseCategories.name))
  })
}

// ─── Course modules ─────────────────────────────────────────────────────────

export interface CourseModuleRow {
  id: number
  courseId: number
  name: string
  order: number
  deletedAt: string | null
  createdAt: string
  categoryCount: number
  itemCount: number
}

export async function listModules(courseId: number): Promise<CourseModuleRow[]> {
  return runDb(async (db) => {
    const moduleRows = await db
      .select({
        id: modules.id,
        courseId: modules.courseId,
        name: modules.name,
        order: modules.order,
        deletedAt: modules.deletedAt,
        createdAt: modules.createdAt,
      })
      .from(modules)
      .where(and(eq(modules.courseId, courseId), isNull(modules.deletedAt)))
      .orderBy(asc(modules.order), asc(modules.id))

    if (moduleRows.length === 0) return []

    const moduleIds = moduleRows.map((m) => m.id)

    const categoryRows = await db
      .select({ moduleId: gradeCategories.moduleId })
      .from(gradeCategories)
      .where(inArray(gradeCategories.moduleId, moduleIds))
    const itemRows = await db
      .select({ moduleId: gradeItems.moduleId })
      .from(gradeItems)
      .where(inArray(gradeItems.moduleId, moduleIds))

    const categoryCount = new Map<number, number>()
    for (const row of categoryRows) {
      categoryCount.set(row.moduleId, (categoryCount.get(row.moduleId) ?? 0) + 1)
    }
    const itemCount = new Map<number, number>()
    for (const row of itemRows) {
      itemCount.set(row.moduleId, (itemCount.get(row.moduleId) ?? 0) + 1)
    }

    return moduleRows.map((module) => ({
      ...module,
      categoryCount: categoryCount.get(module.id) ?? 0,
      itemCount: itemCount.get(module.id) ?? 0,
    }))
  })
}

export async function createCourseModule(input: {
  courseId: number
  name: string
}): Promise<number> {
  return runDb(async (db) => {
    const siblings = await db
      .select({ order: modules.order })
      .from(modules)
      .where(and(eq(modules.courseId, input.courseId), isNull(modules.deletedAt)))
      .orderBy(desc(modules.order))
      .limit(1)
    const nextOrder = (siblings[0]?.order ?? -1) + 1
    const inserted = await db
      .insert(modules)
      .values({ courseId: input.courseId, name: input.name.trim(), order: nextOrder })
      .returning({ id: modules.id })
    const id = inserted[0]?.id
    if (id === undefined) throw new Error("no se pudo crear el módulo")
    return id
  })
}

export async function updateCourseModule(id: number, name: string): Promise<void> {
  await runDb(async (db) => {
    await db.update(modules).set({ name: name.trim() }).where(eq(modules.id, id))
  })
}

export async function deleteCourseModule(id: number): Promise<void> {
  await runDb(async (db) => {
    await db.update(modules).set({ deletedAt: new Date().toISOString() }).where(eq(modules.id, id))
  })
}

export async function reorderModules(courseId: number, orderedIds: number[]): Promise<void> {
  await runDb(async (db) => {
    for (let index = 0; index < orderedIds.length; index += 1) {
      const moduleId = orderedIds[index]
      if (moduleId === undefined) continue
      await db
        .update(modules)
        .set({ order: index })
        .where(and(eq(modules.id, moduleId), eq(modules.courseId, courseId)))
    }
  })
}

// ─── Grade structure (categorías + items, por módulo) ──────────────────────

export interface GradeCategoryRow {
  id: number
  moduleId: number
  parentCategoryId: number | null
  name: string
  maxScore: number
  aggregationMethod: "AVERAGE" | "SUM"
  order: number
}

export interface GradeItemRow {
  id: number
  moduleId: number
  gradeCategoryId: number
  name: string
  maxScore: number
  order: number
}

export interface GradeStructure {
  categories: GradeCategoryRow[]
  items: GradeItemRow[]
}

export async function listGradeStructure(moduleId: number): Promise<GradeStructure> {
  return runDb(async (db) => {
    const categories = await db
      .select({
        id: gradeCategories.id,
        moduleId: gradeCategories.moduleId,
        parentCategoryId: gradeCategories.parentCategoryId,
        name: gradeCategories.name,
        maxScore: gradeCategories.maxScore,
        aggregationMethod: gradeCategories.aggregationMethod,
        order: gradeCategories.order,
      })
      .from(gradeCategories)
      .where(eq(gradeCategories.moduleId, moduleId))
      .orderBy(asc(gradeCategories.order), asc(gradeCategories.id))

    const items = await db
      .select({
        id: gradeItems.id,
        moduleId: gradeItems.moduleId,
        gradeCategoryId: gradeItems.gradeCategoryId,
        name: gradeItems.name,
        maxScore: gradeItems.maxScore,
        order: gradeItems.order,
      })
      .from(gradeItems)
      .where(eq(gradeItems.moduleId, moduleId))
      .orderBy(asc(gradeItems.order), asc(gradeItems.id))

    return { categories, items }
  })
}

export async function createGradeCategory(input: {
  moduleId: number
  parentCategoryId: number | null
  name: string
  maxScore: number
  aggregationMethod: "AVERAGE" | "SUM"
}): Promise<number> {
  return runDb(async (db) => {
    const siblings = await db
      .select({ order: gradeCategories.order })
      .from(gradeCategories)
      .where(
        and(
          eq(gradeCategories.moduleId, input.moduleId),
          input.parentCategoryId === null
            ? isNull(gradeCategories.parentCategoryId)
            : eq(gradeCategories.parentCategoryId, input.parentCategoryId)
        )
      )
      .orderBy(desc(gradeCategories.order))
      .limit(1)
    const nextOrder = (siblings[0]?.order ?? -1) + 1
    const inserted = await db
      .insert(gradeCategories)
      .values({
        moduleId: input.moduleId,
        parentCategoryId: input.parentCategoryId,
        name: input.name.trim(),
        maxScore: input.maxScore,
        aggregationMethod: input.aggregationMethod,
        order: nextOrder,
      })
      .returning({ id: gradeCategories.id })
    const id = inserted[0]?.id
    if (id === undefined) throw new Error("no se pudo crear la categoría")
    return id
  })
}

export async function updateGradeCategory(
  id: number,
  input: { name: string; maxScore: number; aggregationMethod: "AVERAGE" | "SUM" }
): Promise<void> {
  await runDb(async (db) => {
    await db
      .update(gradeCategories)
      .set({
        name: input.name.trim(),
        maxScore: input.maxScore,
        aggregationMethod: input.aggregationMethod,
      })
      .where(eq(gradeCategories.id, id))
  })
}

export async function deleteGradeCategory(id: number): Promise<void> {
  await runDb(async (db) => {
    // Recolectar recursivamente todos los ids descendientes
    const allCats = await db
      .select({ id: gradeCategories.id, parentCategoryId: gradeCategories.parentCategoryId })
      .from(gradeCategories)

    const toDelete = new Set<number>([id])
    let expanded = true
    while (expanded) {
      expanded = false
      for (const cat of allCats) {
        if (
          cat.parentCategoryId !== null &&
          toDelete.has(cat.parentCategoryId) &&
          !toDelete.has(cat.id)
        ) {
          toDelete.add(cat.id)
          expanded = true
        }
      }
    }
    const categoryIds = [...toDelete]

    // Items pertenecientes a esas categorías
    const itemRows = await db
      .select({ id: gradeItems.id })
      .from(gradeItems)
      .where(inArray(gradeItems.gradeCategoryId, categoryIds))

    const itemIds = itemRows.map((r) => r.id)

    if (itemIds.length > 0) {
      await db.delete(grades).where(inArray(grades.gradeItemId, itemIds))
      await db.delete(gradeItems).where(inArray(gradeItems.id, itemIds))
    }

    await db.delete(gradeCategories).where(inArray(gradeCategories.id, categoryIds))
  })
}

export async function reorderGradeCategories(input: {
  moduleId: number
  parentCategoryId: number | null
  orderedIds: number[]
}): Promise<void> {
  await runDb(async (db) => {
    for (let index = 0; index < input.orderedIds.length; index += 1) {
      const catId = input.orderedIds[index]
      if (catId === undefined) continue
      await db
        .update(gradeCategories)
        .set({ order: index })
        .where(
          and(
            eq(gradeCategories.id, catId),
            eq(gradeCategories.moduleId, input.moduleId),
            input.parentCategoryId === null
              ? isNull(gradeCategories.parentCategoryId)
              : eq(gradeCategories.parentCategoryId, input.parentCategoryId)
          )
        )
    }
  })
}

export async function createGradeItem(input: {
  moduleId: number
  gradeCategoryId: number
  name: string
  maxScore: number
}): Promise<number> {
  return runDb(async (db) => {
    const siblings = await db
      .select({ order: gradeItems.order })
      .from(gradeItems)
      .where(eq(gradeItems.gradeCategoryId, input.gradeCategoryId))
      .orderBy(desc(gradeItems.order))
      .limit(1)
    const nextOrder = (siblings[0]?.order ?? -1) + 1
    const inserted = await db
      .insert(gradeItems)
      .values({
        moduleId: input.moduleId,
        gradeCategoryId: input.gradeCategoryId,
        name: input.name.trim(),
        maxScore: input.maxScore,
        order: nextOrder,
      })
      .returning({ id: gradeItems.id })
    const id = inserted[0]?.id
    if (id === undefined) throw new Error("no se pudo crear el ítem")
    return id
  })
}

export async function updateGradeItem(
  id: number,
  input: { name: string; maxScore: number }
): Promise<void> {
  await runDb(async (db) => {
    await db
      .update(gradeItems)
      .set({ name: input.name.trim(), maxScore: input.maxScore })
      .where(eq(gradeItems.id, id))
  })
}

export async function deleteGradeItem(id: number): Promise<void> {
  await runDb(async (db) => {
    await db.delete(grades).where(eq(grades.gradeItemId, id))
    await db.delete(gradeItems).where(eq(gradeItems.id, id))
  })
}

export async function reorderGradeItems(input: {
  gradeCategoryId: number
  orderedIds: number[]
}): Promise<void> {
  await runDb(async (db) => {
    for (let index = 0; index < input.orderedIds.length; index += 1) {
      const itemId = input.orderedIds[index]
      if (itemId === undefined) continue
      await db
        .update(gradeItems)
        .set({ order: index })
        .where(
          and(eq(gradeItems.id, itemId), eq(gradeItems.gradeCategoryId, input.gradeCategoryId))
        )
    }
  })
}
