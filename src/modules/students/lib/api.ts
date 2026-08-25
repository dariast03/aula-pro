import { and, asc, eq, inArray, isNotNull, isNull } from "drizzle-orm"

import { runDb } from "@/lib/db/run-db"
import { students, tenants } from "@/lib/db/schema"

import type { StudentInput, StudentRow } from "./types"

async function requireTenantId(): Promise<number> {
  return runDb(async (db) => {
    const rows = await db.select({ id: tenants.id }).from(tenants).limit(1)
    const tenant = rows[0]
    if (!tenant) {
      throw new Error("no hay una institución configurada todavía")
    }
    return tenant.id
  })
}

export type StudentStatusFilter = "active" | "archived" | "all"

export interface ListStudentsOptions {
  status: StudentStatusFilter
  /** Vacío o ausente = todos los sexos. */
  sex?: Array<"M" | "F">
}

function optionalText(value: string | null | undefined): string | null {
  const trimmed = value?.trim()
  return trimmed ? trimmed : null
}

export async function listStudents(options: ListStudentsOptions): Promise<StudentRow[]> {
  return runDb(async (db) => {
    const tenantId = await requireTenantId()

    const archivedCondition =
      options.status === "active"
        ? isNull(students.deletedAt)
        : options.status === "archived"
          ? isNotNull(students.deletedAt)
          : undefined

    const conditions = [eq(students.tenantId, tenantId)]
    if (archivedCondition) conditions.push(archivedCondition)
    if (options.sex && options.sex.length > 0) conditions.push(inArray(students.sex, options.sex))

    return db
      .select({
        id: students.id,
        firstName: students.firstName,
        lastName: students.lastName,
        motherLastName: students.motherLastName,
        documentNumber: students.documentNumber,
        rude: students.rude,
        sex: students.sex,
        deletedAt: students.deletedAt,
        createdAt: students.createdAt,
      })
      .from(students)
      .where(and(...conditions))
      .orderBy(asc(students.lastName), asc(students.motherLastName), asc(students.firstName))
  })
}

function normalizeSex(value: string | null | undefined): string | null {
  return value === "M" || value === "F" ? value : null
}

export async function createStudent(input: StudentInput): Promise<void> {
  await runDb(async (db) => {
    const tenantId = await requireTenantId()
    await db.insert(students).values({
      tenantId,
      firstName: input.firstName.trim(),
      lastName: input.lastName.trim(),
      motherLastName: optionalText(input.motherLastName),
      documentNumber: optionalText(input.documentNumber),
      rude: optionalText(input.rude),
      sex: normalizeSex(input.sex),
    })
  })
}

export interface UpdateStudentInput extends StudentInput {
  id: number
}

export async function updateStudent(input: UpdateStudentInput): Promise<void> {
  await runDb(async (db) => {
    await db
      .update(students)
      .set({
        firstName: input.firstName.trim(),
        lastName: input.lastName.trim(),
        motherLastName: optionalText(input.motherLastName),
        documentNumber: optionalText(input.documentNumber),
        rude: optionalText(input.rude),
        sex: normalizeSex(input.sex),
      })
      .where(eq(students.id, input.id))
  })
}

export async function setStudentDeleted(id: number, deleted: boolean): Promise<void> {
  await runDb(async (db) => {
    await db
      .update(students)
      .set({ deletedAt: deleted ? new Date().toISOString() : null })
      .where(eq(students.id, id))
  })
}
