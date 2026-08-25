import { and, eq } from "drizzle-orm"

import { runDb } from "@/lib/db/run-db"
import {
  attendanceStatuses,
  courseCategories,
  courses,
  DEFAULT_ATTENDANCE_STATUSES,
  DEFAULT_ENROLLMENT_STATUS_NAMES,
  enrollmentStatuses,
  enrollments,
  membershipRoleValues,
  memberships,
  periods,
  students,
  tenantProfiles,
  tenants,
  users,
} from "@/lib/db/schema"

export interface DemoSeedResult {
  userId: number
  tenantId: number
  firstPeriodId: number
}

const DEMO_TEACHER = {
  name: "María Fernández",
  email: "maria.demo@aula.pro",
}

const DEMO_INSTITUTION = {
  name: "Instituto de Confección Textil Demo",
  legalName: "Instituto de Confección Textil Demo",
  address: "Av. Educación 123, La Paz",
  directorName: "Lic. Carmen Rojas",
}

const DEMO_AREA_PARENT = "Confección Textil"
const DEMO_AREA_CHILDREN = ["Básico", "Auxiliar", "Medio 1", "Medio 2"]

function buildDemoPeriods(year: number) {
  return [
    {
      name: `SEMESTRE I ${year}`,
      startDate: `${year}-02-01`,
      endDate: `${year}-06-30`,
    },
    {
      name: `SEMESTRE II ${year}`,
      startDate: `${year}-07-01`,
      endDate: `${year}-11-30`,
    },
  ]
}

async function createFaker() {
  const { Faker, es } = await import("@faker-js/faker")
  return new Faker({ locale: es })
}

function uniqueDocNumbers(faker: Awaited<ReturnType<typeof createFaker>>, count: number): string[] {
  const set = new Set<string>()
  while (set.size < count) {
    set.add(faker.string.numeric({ length: 7, allowLeadingZeros: false }))
  }
  return [...set]
}

function uniqueRudes(faker: Awaited<ReturnType<typeof createFaker>>, count: number): string[] {
  const set = new Set<string>()
  while (set.size < count) {
    set.add(`RUDE${faker.string.numeric({ length: 6, allowLeadingZeros: false })}`)
  }
  return [...set]
}

export async function seedDemoData(): Promise<DemoSeedResult> {
  const year = new Date().getFullYear()
  const demoPeriods = buildDemoPeriods(year)
  const faker = await createFaker()

  return runDb(async (db) => {
    const insertedUsers = await db
      .insert(users)
      .values({ name: DEMO_TEACHER.name, email: DEMO_TEACHER.email })
      .returning({ id: users.id })
    const userId = insertedUsers[0]?.id
    if (userId === undefined) throw new Error("no se pudo crear el usuario demo")

    const insertedTenants = await db
      .insert(tenants)
      .values({ name: DEMO_INSTITUTION.name })
      .returning({ id: tenants.id })
    const tenantId = insertedTenants[0]?.id
    if (tenantId === undefined) throw new Error("no se pudo crear la institución demo")

    await db.insert(tenantProfiles).values({
      tenantId,
      legalName: DEMO_INSTITUTION.legalName,
      address: DEMO_INSTITUTION.address,
      defaultDirectorName: DEMO_INSTITUTION.directorName,
    })

    await db.insert(memberships).values({
      userId,
      tenantId,
      role: membershipRoleValues.teacher,
    })

    const insertedPeriods = []
    for (const period of demoPeriods) {
      const rows = await db
        .insert(periods)
        .values({
          tenantId,
          name: period.name,
          startDate: period.startDate,
          endDate: period.endDate,
        })
        .returning({ id: periods.id })
      const periodId = rows[0]?.id
      if (periodId === undefined) throw new Error("no se pudo crear un período demo")
      insertedPeriods.push({ ...period, id: periodId })
    }
    const firstPeriodId = insertedPeriods[0]?.id
    if (firstPeriodId === undefined) throw new Error("no hay período inicial")

    await db
      .insert(enrollmentStatuses)
      .values(DEFAULT_ENROLLMENT_STATUS_NAMES.map((name) => ({ tenantId, name })))
    await db.insert(attendanceStatuses).values(
      DEFAULT_ATTENDANCE_STATUSES.map((status) => ({
        tenantId,
        name: status.name,
        shortName: status.shortName,
        color: status.color,
        sortOrder: status.sortOrder,
      }))
    )

    const parentRows = await db
      .insert(courseCategories)
      .values({ tenantId, name: DEMO_AREA_PARENT })
      .returning({ id: courseCategories.id })
    const parentId = parentRows[0]?.id
    if (parentId === undefined) throw new Error("no se pudo crear el área padre demo")

    const childIds: Array<{ id: number; name: string }> = []
    for (const childName of DEMO_AREA_CHILDREN) {
      const rows = await db
        .insert(courseCategories)
        .values({ tenantId, parentCategoryId: parentId, name: childName })
        .returning({ id: courseCategories.id })
      const childId = rows[0]?.id
      if (childId === undefined) throw new Error(`no se pudo crear el nivel ${childName}`)
      childIds.push({ id: childId, name: childName })
    }

    const firstPeriod = insertedPeriods[0]
    if (!firstPeriod) throw new Error("período demo faltante")

    const courseIds: number[] = []
    for (const child of childIds) {
      const courseName = `${DEMO_AREA_PARENT} / ${child.name} / ${firstPeriod.name}`
      const rows = await db
        .insert(courses)
        .values({
          tenantId,
          courseCategoryId: child.id,
          periodId: firstPeriod.id,
          name: courseName,
        })
        .returning({ id: courses.id })
      const courseId = rows[0]?.id
      if (courseId === undefined) throw new Error(`no se pudo crear el curso ${courseName}`)
      courseIds.push(courseId)
    }

    const studentsPerCourse = courseIds.map(() =>
      faker.number.int({ min: 15, max: 30 })
    )
    const totalStudents = studentsPerCourse.reduce((a, b) => a + b, 0)

    const docNumbers = uniqueDocNumbers(faker, totalStudents)
    const rudes = uniqueRudes(faker, totalStudents)

    const insertedStudentIds: number[] = []
    for (let i = 0; i < totalStudents; i += 1) {
      const sex = faker.person.sexType()
      const firstName = faker.person.firstName(sex)
      const lastName = faker.person.lastName()
      const motherLastName = faker.person.lastName()
      const documentNumber = docNumbers[i]
      const rude = rudes[i]
      if (!documentNumber || !rude) continue
      const rows = await db
        .insert(students)
        .values({
          tenantId,
          firstName,
          lastName,
          motherLastName,
          documentNumber,
          rude,
          sex: sex === "male" ? "M" : "F",
        })
        .returning({ id: students.id })
      const studentId = rows[0]?.id
      if (studentId !== undefined) insertedStudentIds.push(studentId)
    }

    const activoRows = await db
      .select({ id: enrollmentStatuses.id })
      .from(enrollmentStatuses)
      .where(and(eq(enrollmentStatuses.tenantId, tenantId), eq(enrollmentStatuses.name, "Activo")))
      .limit(1)

    let activoId = activoRows[0]?.id
    if (activoId === undefined) {
      const anyStatus = await db
        .select({ id: enrollmentStatuses.id })
        .from(enrollmentStatuses)
        .where(eq(enrollmentStatuses.tenantId, tenantId))
        .limit(1)
      activoId = anyStatus[0]?.id
    }
    if (activoId === undefined) throw new Error("no hay estado de inscripción Activo")

    let studentIdx = 0
    for (let courseIndex = 0; courseIndex < courseIds.length; courseIndex += 1) {
      const courseId = courseIds[courseIndex]
      if (courseId === undefined) continue
      const count = studentsPerCourse[courseIndex] ?? 0
      const picked = insertedStudentIds.slice(studentIdx, studentIdx + count)
      studentIdx += count
      for (const studentId of picked) {
        await db
          .insert(enrollments)
          .values({ courseId, studentId, enrollmentStatusId: activoId })
          .onConflictDoNothing({ target: [enrollments.studentId, enrollments.courseId] })
      }
    }

    return { userId, tenantId, firstPeriodId }
  })
}
