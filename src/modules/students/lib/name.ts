export interface StudentNameParts {
  firstName: string
  /** Apellido paterno. */
  lastName: string
  /** Apellido materno (opcional). */
  motherLastName?: string | null
}

/**
 * Nombre completo para mostrar: apellido paterno, materno y nombres.
 * Ej. "Torrez Mamani María".
 */
export function formatStudentName(student: StudentNameParts): string {
  return [student.lastName, student.motherLastName ?? "", student.firstName]
    .map((part) => part.trim())
    .filter((part) => part.length > 0)
    .join(" ")
}

/** Orden alfabético: paterno → materno → nombres. */
export function compareStudentNames(a: StudentNameParts, b: StudentNameParts): number {
  return (
    a.lastName.localeCompare(b.lastName) ||
    (a.motherLastName ?? "").localeCompare(b.motherLastName ?? "") ||
    a.firstName.localeCompare(b.firstName)
  )
}
