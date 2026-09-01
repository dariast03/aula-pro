import { and, asc, eq, inArray } from "drizzle-orm"

import { runDb } from "@/lib/db/run-db"
import {
  enrollments,
  gradeCategories,
  gradeItems,
  grades,
  modules,
  students,
} from "@/lib/db/schema"
import { compareStudentNames } from "@/modules/students/lib/name"

import { gradeKey } from "./types"
import type { GradeDelete, GradeRecords, GradeSheetData, GradeUpsert } from "./types"

/**
 * Planilla de calificaciones de un módulo: matrícula del curso padre + árbol de
 * categorías/ítems del módulo + notas existentes. Single-table queries con merge
 * en JS (el plugin libsql pisa columnas duplicadas en joins).
 */
export async function listGradeSheet(moduleId: number): Promise<GradeSheetData> {
  return runDb(async (db) => {
    const moduleRows = await db
      .select({ courseId: modules.courseId })
      .from(modules)
      .where(eq(modules.id, moduleId))
      .limit(1)
    const courseId = moduleRows[0]?.courseId
    if (courseId === undefined) {
      return { categories: [], items: [], roster: [], records: {} }
    }

    const enrollmentRows = await db
      .select({ enrollmentId: enrollments.id, studentId: enrollments.studentId })
      .from(enrollments)
      .where(eq(enrollments.courseId, courseId))
      .orderBy(asc(enrollments.id))

    if (enrollmentRows.length === 0) {
      return { categories: [], items: [], roster: [], records: {} }
    }

    const studentRows = await db
      .select({
        id: students.id,
        firstName: students.firstName,
        lastName: students.lastName,
        motherLastName: students.motherLastName,
        sex: students.sex,
      })
      .from(students)
      .where(
        inArray(
          students.id,
          enrollmentRows.map((e) => e.studentId)
        )
      )

    const categoryRows = await db
      .select({
        id: gradeCategories.id,
        parentCategoryId: gradeCategories.parentCategoryId,
        name: gradeCategories.name,
        maxScore: gradeCategories.maxScore,
        aggregationMethod: gradeCategories.aggregationMethod,
        order: gradeCategories.order,
      })
      .from(gradeCategories)
      .where(eq(gradeCategories.moduleId, moduleId))
      .orderBy(asc(gradeCategories.order))

    const itemRows = await db
      .select({
        id: gradeItems.id,
        gradeCategoryId: gradeItems.gradeCategoryId,
        name: gradeItems.name,
        maxScore: gradeItems.maxScore,
        order: gradeItems.order,
      })
      .from(gradeItems)
      .where(eq(gradeItems.moduleId, moduleId))
      .orderBy(asc(gradeItems.order))

    const gradeRows = await db
      .select({
        enrollmentId: grades.enrollmentId,
        gradeItemId: grades.gradeItemId,
        score: grades.score,
      })
      .from(grades)
      .where(
        inArray(
          grades.enrollmentId,
          enrollmentRows.map((e) => e.enrollmentId)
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
          sex: student.sex,
        }
      })
      .filter((row) => row !== null)
      .sort(compareStudentNames)

    const records: GradeRecords = {}
    for (const row of gradeRows) {
      records[gradeKey(row.enrollmentId, row.gradeItemId)] = row.score
    }

    return { categories: categoryRows, items: itemRows, roster, records }
  })
}

/** Guarda el lote del botón Guardar: upserts + borrados (celda vaciada). */
export async function saveGradeSheet(input: {
  upserts: GradeUpsert[]
  deletes: GradeDelete[]
}): Promise<void> {
  await runDb(async (db) => {
    for (const upsert of input.upserts) {
      await db
        .insert(grades)
        .values({
          enrollmentId: upsert.enrollmentId,
          gradeItemId: upsert.gradeItemId,
          score: upsert.score,
        })
        .onConflictDoUpdate({
          target: [grades.enrollmentId, grades.gradeItemId],
          set: { score: upsert.score },
        })
    }

    for (const remove of input.deletes) {
      await db
        .delete(grades)
        .where(
          and(
            eq(grades.enrollmentId, remove.enrollmentId),
            eq(grades.gradeItemId, remove.gradeItemId)
          )
        )
    }
  })
}
