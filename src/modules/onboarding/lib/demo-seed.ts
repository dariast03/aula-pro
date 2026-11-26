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
  activePeriodId: number | null
}

const DEMO_TEACHER = {
  name: "Mirta Tarifa Tarifa",
  email: "mirta.demo@aula.pro",
}

const DEMO_INSTITUTION = {
  name: "Cea Tarija Adultos",
  legalName: "Cea Tarija Adultos",
  address: "B/Avaroa",
  directorName: "Lic. Ilsen Torrejon Fuentes",
}

const DEMO_AREA_PARENT = "Confección Textil"
const DEMO_AREA_CHILDREN = ["Básico", "Auxiliar", "Medio 1", "Medio 2"]

function buildDemoPeriods(year: number) {
  return [
    {
      name: `SEMESTRE I ${year}`,
      startDate: `${year}-02-01`,
      endDate: `${year}-07-31`,
    },
    {
      name: `SEMESTRE II ${year}`,
      startDate: `${year}-08-01`,
      endDate: `${year}-12-31`,
    },
  ]
}

interface DemoStudent {
  rude: string
  documentNumber: string
  firstName: string
  lastName: string
  motherLastName: string | null
}

/** Estudiantes reales de CEA Tarija Adultos, por nivel. */
const DEMO_STUDENTS_BY_LEVEL: Record<string, DemoStudent[]> = {
  Básico: [
    {
      rude: "813700012010975",
      documentNumber: "10542036",
      firstName: "OLINDA INES",
      lastName: "CAYO",
      motherLastName: "MOREJON",
    },
    {
      rude: "8173007620071462",
      documentNumber: "7188153",
      firstName: "EMILY CARLA",
      lastName: "COPA",
      motherLastName: "CASTRO",
    },
    {
      rude: "8169000920076A",
      documentNumber: "7240077",
      firstName: "YOVANA LEUCARIA",
      lastName: "DURAN",
      motherLastName: "SILBERA",
    },
    {
      rude: "8173020120265107",
      documentNumber: "7478440",
      firstName: "FAVIOLA",
      lastName: "FRANCO",
      motherLastName: "FARFAN",
    },
    {
      rude: "81730182200956",
      documentNumber: "13628920",
      firstName: "LUZ CAMILA",
      lastName: "GUZMAN",
      motherLastName: "CHAMBI",
    },
    {
      rude: "817302012026699",
      documentNumber: "7116782",
      firstName: "CRISTINA",
      lastName: "HEREDIA",
      motherLastName: "ESPINDOLA",
    },
    {
      rude: "8173020120265655",
      documentNumber: "5041223",
      firstName: "YOLANDA",
      lastName: "RUIZ",
      motherLastName: "TARRAGA",
    },
    {
      rude: "8173001620103837",
      documentNumber: "10706096",
      firstName: "SIBELY ALEJANDRA",
      lastName: "SOLIZ",
      motherLastName: "VELASQUEZ",
    },
  ],
  Auxiliar: [
    {
      rude: "817301012007158",
      documentNumber: "10622244",
      firstName: "ALEJANDRA LIMBANIA",
      lastName: "BENITEZ",
      motherLastName: "TEJERINA",
    },
    {
      rude: "8173006720151006",
      documentNumber: "13881068",
      firstName: "ANGELA TERESA",
      lastName: "CHUQUIMIA",
      motherLastName: "CARI",
    },
    {
      rude: "817301672009154",
      documentNumber: "7535312",
      firstName: "HILDA",
      lastName: "CONDORI",
      motherLastName: "IBARRA",
    },
    {
      rude: "8173020120261960",
      documentNumber: "3548099",
      firstName: "PATRICIA NOEMI",
      lastName: "MIRANDA",
      motherLastName: "CLAURE",
    },
    {
      rude: "817300812007922",
      documentNumber: "10625387",
      firstName: "ELFI DANIELA",
      lastName: "SORUCO",
      motherLastName: "SILVERA",
    },
    {
      rude: "8173020120266128",
      documentNumber: "7175837",
      firstName: "GLORIA ROXANA",
      lastName: "VELASQUEZ",
      motherLastName: "CARDOZO",
    },
  ],
  "Medio 1": [],
  "Medio 2": [
    {
      rude: "8173018720102362",
      documentNumber: "7217561",
      firstName: "NANCY PATRICIA",
      lastName: "VERGARA",
      motherLastName: null,
    },
    {
      rude: "81730201202563A",
      documentNumber: "5619111",
      firstName: "JUANITA",
      lastName: "BECERRA",
      motherLastName: "MUIBA",
    },
    {
      rude: "8173019320132768",
      documentNumber: "7120854",
      firstName: "CARLA NINFA",
      lastName: "CALLE",
      motherLastName: "AGUILAR",
    },
    {
      rude: "8173007920097464",
      documentNumber: "7204603",
      firstName: "ANA IZABEL",
      lastName: "CASAZOLA",
      motherLastName: "FERNANDEZ",
    },
    {
      rude: "8173020120252571",
      documentNumber: "6783662",
      firstName: "LILIAN",
      lastName: "GARCIA",
      motherLastName: "RODRIGUEZ",
    },
    {
      rude: "817300222008230",
      documentNumber: "10626610",
      firstName: "CECILIA CAROL",
      lastName: "RAMOS",
      motherLastName: "VARGAS",
    },
    {
      rude: "8173005820075011",
      documentNumber: "10640196",
      firstName: "NAYELI",
      lastName: "ROMERO",
      motherLastName: "CHOQUE",
    },
  ],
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
    // Ya estamos en el segundo semestre del año: el período activo es el último
    // (SEMESTRE II), y ahí es donde se registran cursos y estudiantes.
    const activePeriodId = insertedPeriods[insertedPeriods.length - 1]?.id
    if (activePeriodId === undefined) throw new Error("no hay período activo")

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

    const activePeriod = insertedPeriods[insertedPeriods.length - 1]
    if (!activePeriod) throw new Error("período activo faltante")

    const courseIds: number[] = []
    for (const child of childIds) {
      const courseName = `${DEMO_AREA_PARENT} / ${child.name} / ${activePeriod.name}`
      const rows = await db
        .insert(courses)
        .values({
          tenantId,
          courseCategoryId: child.id,
          periodId: activePeriod.id,
          name: courseName,
        })
        .returning({ id: courses.id })
      const courseId = rows[0]?.id
      if (courseId === undefined) throw new Error(`no se pudo crear el curso ${courseName}`)
      courseIds.push(courseId)
    }

    const courseIdByLevel = new Map<string, number>()
    for (let index = 0; index < childIds.length; index += 1) {
      const child = childIds[index]
      const courseId = courseIds[index]
      if (courseId !== undefined) courseIdByLevel.set(child.name, courseId)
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

    for (const [levelName, specs] of Object.entries(DEMO_STUDENTS_BY_LEVEL)) {
      const courseId = courseIdByLevel.get(levelName)
      if (courseId === undefined) continue
      for (const spec of specs) {
        const rows = await db
          .insert(students)
          .values({
            tenantId,
            documentNumber: spec.documentNumber,
            rude: spec.rude,
            firstName: spec.firstName,
            lastName: spec.lastName,
            motherLastName: spec.motherLastName,
            sex: "F",
          })
          .returning({ id: students.id })
        const studentId = rows[0]?.id
        if (studentId === undefined) continue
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

    // Notas demo: las mismas 18 calificaciones para toda la planilla del módulo 1 del
    // curso Auxiliar (donde está BENITEZ TEJERINA ALEJANDRA LIMBANIA, la de la foto).
    const demoGradesCourseId = courseIdByLevel.get("Auxiliar") ?? courseIds[0]

    const demoModuleItemKeys = new Map<string, number>()
    for (const courseId of courseIds) {
      const moduleIds = moduleIdsByCourse.get(courseId) ?? []
      for (let index = 0; index < moduleIds.length; index += 1) {
        const moduleId = moduleIds[index]
        if (moduleId === undefined) continue
        const itemIdByKey = await seedModuleStructure(moduleId, index)
        if (courseId === demoGradesCourseId && index === 0) {
          for (const [key, id] of itemIdByKey) demoModuleItemKeys.set(key, id)
        }
      }
    }

    if (demoGradesCourseId !== undefined) {
      const enrollmentRows = await db
        .select({ id: enrollments.id })
        .from(enrollments)
        .where(eq(enrollments.courseId, demoGradesCourseId))

      for (const row of enrollmentRows) {
        for (const [itemKey, score] of Object.entries(GRADE_SCORE_BY_ITEM)) {
          const gradeItemId = demoModuleItemKeys.get(itemKey)
          if (gradeItemId === undefined) continue
          await db
            .insert(grades)
            .values({ enrollmentId: row.id, gradeItemId, score })
            .onConflictDoNothing({ target: [grades.enrollmentId, grades.gradeItemId] })
        }
      }
    }

    return { userId, tenantId, activePeriodId }
  })
}
