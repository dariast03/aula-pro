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
  gradeCategories,
  gradeItems,
  grades,
  membershipRoleValues,
  memberships,
  modules,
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

type GradeAggregationMethod = "AVERAGE" | "SUM"

interface GradeCategorySpec {
  key: string
  parent: string | null
  name: string
  maxScore: number
  method: GradeAggregationMethod
  order: number
}

interface GradeItemSpec {
  key: string
  cat: string
  name: string
  maxScore: number
  order: number
}

/** Árbol de calificaciones (curso demo "Contabilidad Básica — Medio I A"). */
const GRADE_CATEGORY_SPECS: GradeCategorySpec[] = [
  { key: "gc1", parent: null, name: "Heteroevaluación", maxScore: 90, method: "SUM", order: 1 },
  { key: "gc2", parent: null, name: "Autoevaluación", maxScore: 10, method: "SUM", order: 2 },
  { key: "gc3", parent: "gc1", name: "SER", maxScore: 10, method: "AVERAGE", order: 1 },
  { key: "gc4", parent: "gc1", name: "SABER", maxScore: 30, method: "AVERAGE", order: 2 },
  { key: "gc5", parent: "gc1", name: "HACER", maxScore: 40, method: "SUM", order: 3 },
  { key: "gc6", parent: "gc5", name: "Proceso", maxScore: 20, method: "AVERAGE", order: 1 },
  { key: "gc7", parent: "gc5", name: "Producto", maxScore: 20, method: "AVERAGE", order: 2 },
  { key: "gc8", parent: "gc1", name: "Decidir", maxScore: 10, method: "AVERAGE", order: 4 },
  { key: "gc9", parent: "gc2", name: "Ser", maxScore: 5, method: "AVERAGE", order: 1 },
  { key: "gc10", parent: "gc2", name: "Decidir", maxScore: 5, method: "AVERAGE", order: 2 },
]

/** Indicadores fijos (SER, SABER, Decidir y autoevaluación), iguales en cada módulo. */
const BASE_ITEM_SPECS: GradeItemSpec[] = [
  { key: "gi1", cat: "gc3", name: "Tolerancia", maxScore: 10, order: 1 },
  { key: "gi2", cat: "gc3", name: "Responsabilidad", maxScore: 10, order: 2 },
  { key: "gi3", cat: "gc4", name: "Sabe a quiénes se dirige", maxScore: 30, order: 1 },
  { key: "gi4", cat: "gc4", name: "Sabe porqué quiere hacerlo", maxScore: 30, order: 2 },
  {
    key: "gi5",
    cat: "gc4",
    name: "Sabe para quién está dirigido el proyecto",
    maxScore: 30,
    order: 3,
  },
  {
    key: "gi6",
    cat: "gc4",
    name: "Sabe el tiempo de duración del proyecto",
    maxScore: 30,
    order: 4,
  },
  { key: "gi15", cat: "gc8", name: "Busca información adicional", maxScore: 10, order: 1 },
  { key: "gi16", cat: "gc8", name: "Tiene clara la idea del proyecto", maxScore: 10, order: 2 },
  { key: "gi17", cat: "gc9", name: "Ser (autoevaluación)", maxScore: 5, order: 1 },
  { key: "gi18", cat: "gc10", name: "Decidir (autoevaluación)", maxScore: 5, order: 1 },
]

/** Actividades de HACER (Proceso/Producto) que varían por módulo. */
const HACER_ACTIVITIES: Array<{ proceso: string[]; producto: string[] }> = [
  {
    proceso: [
      "Análisis de riesgos",
      "Identifica las necesidades del proyecto",
      "Realiza objetivos claros",
      "Realiza cálculos de costo del proyecto",
    ],
    producto: [
      "Presenta las actividades",
      "Presenta los objetivos redactados",
      "Presenta cuaderno de apuntes",
      "Presenta el tiempo que durará el proyecto",
    ],
  },
  {
    proceso: ["Toma de medidas", "Traza el patrón base", "Verifica proporciones", "Corta la tela"],
    producto: ["Une las piezas", "Ajusta la costura", "Remata los bordes", "Plancha la prenda"],
  },
  {
    proceso: ["Diseña el modelo", "Elige la tela", "Calcula el consumo", "Prepara el molde"],
    producto: ["Cose el prototipo", "Prueba el ajuste", "Corrige detalles", "Entrega la prenda"],
  },
  {
    proceso: [
      "Investiga tendencias",
      "Selecciona avíos",
      "Presupuesta materiales",
      "Organiza el taller",
    ],
    producto: [
      "Confecciona el lote",
      "Controla la calidad",
      "Empaca el producto",
      "Presenta el informe",
    ],
  },
  {
    proceso: ["Planifica la producción", "Asigna tareas", "Maneja tiempos", "Supervisa el avance"],
    producto: [
      "Evalúa el resultado",
      "Registra el proceso",
      "Presenta evidencias",
      "Autoevalúa el trabajo",
    ],
  },
]

/** Indicadores HACER para un módulo: mismas categorías, actividades distintas. */
function buildHacerSpecs(moduleIndex: number): GradeItemSpec[] {
  const acts = HACER_ACTIVITIES[moduleIndex] ?? HACER_ACTIVITIES[0]!
  const isFirst = moduleIndex === 0
  const specs: GradeItemSpec[] = []
  acts.proceso.forEach((name, index) => {
    specs.push({
      key: isFirst ? `gi${7 + index}` : `m${moduleIndex}p${index + 1}`,
      cat: "gc6",
      name,
      maxScore: 20,
      order: index + 1,
    })
  })
  acts.producto.forEach((name, index) => {
    specs.push({
      key: isFirst ? `gi${11 + index}` : `m${moduleIndex}d${index + 1}`,
      cat: "gc7",
      name,
      maxScore: 20,
      order: index + 1,
    })
  })
  return specs
}

/** Notas demo (fila BENITEZ TEJERINA ALEJANDRA LIMBANIA en la foto). */
const GRADE_SCORE_BY_ITEM: Record<string, number> = {
  gi1: 9,
  gi2: 9,
  gi3: 16,
  gi4: 16,
  gi5: 14,
  gi6: 16,
  gi7: 15,
  gi8: 15,
  gi9: 15,
  gi10: 15,
  gi11: 15,
  gi12: 16,
  gi13: 17,
  gi14: 18,
  gi15: 8,
  gi16: 8,
  gi17: 4,
  gi18: 4,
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

    const studentsPerCourse = courseIds.map(() => faker.number.int({ min: 15, max: 30 }))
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

    // --- Módulos y estructura de calificaciones demo ---
    // Cada curso tiene 5 módulos; cada módulo comparte el árbol de categorías
    // (SER/SABER/HACER/DECIDIR) pero con actividades de HACER propias.
    const MODULE_NAMES = ["Módulo 1", "Módulo 2", "Módulo 3", "Módulo 4", "Módulo 5"]
    const firstCourseId = courseIds[0]

    const moduleIdsByCourse = new Map<number, number[]>()
    for (const courseId of courseIds) {
      const ids: number[] = []
      for (let index = 0; index < MODULE_NAMES.length; index += 1) {
        const rows = await db
          .insert(modules)
          .values({ courseId, name: MODULE_NAMES[index]!, order: index })
          .returning({ id: modules.id })
        const id = rows[0]?.id
        if (id !== undefined) ids.push(id)
      }
      moduleIdsByCourse.set(courseId, ids)
    }

    async function seedModuleStructure(moduleId: number, moduleIndex: number) {
      const catIdByKey = new Map<string, number>()
      for (const spec of GRADE_CATEGORY_SPECS) {
        const parentId = spec.parent === null ? null : (catIdByKey.get(spec.parent) ?? null)
        const rows = await db
          .insert(gradeCategories)
          .values({
            moduleId,
            parentCategoryId: parentId,
            name: spec.name,
            maxScore: spec.maxScore,
            aggregationMethod: spec.method,
            order: spec.order,
          })
          .returning({ id: gradeCategories.id })
        const id = rows[0]?.id
        if (id === undefined) throw new Error(`no se pudo crear la categoría ${spec.key}`)
        catIdByKey.set(spec.key, id)
      }

      const specs = [...BASE_ITEM_SPECS, ...buildHacerSpecs(moduleIndex)]
      const itemIdByKey = new Map<string, number>()
      for (const spec of specs) {
        const categoryId = catIdByKey.get(spec.cat)
        if (categoryId === undefined) continue
        const rows = await db
          .insert(gradeItems)
          .values({
            moduleId,
            gradeCategoryId: categoryId,
            name: spec.name,
            maxScore: spec.maxScore,
            order: spec.order,
          })
          .returning({ id: gradeItems.id })
        const id = rows[0]?.id
        if (id !== undefined) itemIdByKey.set(spec.key, id)
      }
      return itemIdByKey
    }

    const firstCourseModuleItemKeys = new Map<string, number>()
    for (const courseId of courseIds) {
      const moduleIds = moduleIdsByCourse.get(courseId) ?? []
      for (let index = 0; index < moduleIds.length; index += 1) {
        const moduleId = moduleIds[index]
        if (moduleId === undefined) continue
        const itemIdByKey = await seedModuleStructure(moduleId, index)
        if (courseId === firstCourseId && index === 0) {
          for (const [key, id] of itemIdByKey) firstCourseModuleItemKeys.set(key, id)
        }
      }
    }

    // Estudiante demo con los datos reales de la foto + notas en el primer módulo.
    if (firstCourseId !== undefined) {
      const benitezRows = await db
        .insert(students)
        .values({
          tenantId,
          firstName: "ALEJANDRA LIMBANIA",
          lastName: "BENITEZ",
          motherLastName: "TEJERINA",
          documentNumber: uniqueDocNumbers(faker, 1)[0],
          rude: uniqueRudes(faker, 1)[0],
          sex: "F",
        })
        .returning({ id: students.id })
      const benitezId = benitezRows[0]?.id

      // Matriculados del primer curso (incluye a BENITEZ).
      const enrollmentIds: number[] = []
      if (benitezId !== undefined) {
        const rows = await db
          .insert(enrollments)
          .values({ courseId: firstCourseId, studentId: benitezId, enrollmentStatusId: activoId })
          .onConflictDoNothing({ target: [enrollments.studentId, enrollments.courseId] })
          .returning({ id: enrollments.id })
        if (rows[0]?.id !== undefined) enrollmentIds.push(rows[0].id)
      }
      const existingEnrollments = await db
        .select({ id: enrollments.id })
        .from(enrollments)
        .where(eq(enrollments.courseId, firstCourseId))
      for (const row of existingEnrollments) {
        if (!enrollmentIds.includes(row.id)) enrollmentIds.push(row.id)
      }

      // Notas demo: las mismas 18 calificaciones para toda la planilla del módulo 1.
      for (const enrollmentId of enrollmentIds) {
        for (const [itemKey, score] of Object.entries(GRADE_SCORE_BY_ITEM)) {
          const gradeItemId = firstCourseModuleItemKeys.get(itemKey)
          if (gradeItemId === undefined) continue
          await db
            .insert(grades)
            .values({ enrollmentId, gradeItemId, score })
            .onConflictDoNothing({ target: [grades.enrollmentId, grades.gradeItemId] })
        }
      }
    }

    return { userId, tenantId, firstPeriodId }
  })
}
