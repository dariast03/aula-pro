export interface GradeCategoryRow {
  id: number
  parentCategoryId: number | null
  name: string
  maxScore: number
  aggregationMethod: "AVERAGE" | "SUM"
  order: number
}

export interface GradeItemRow {
  id: number
  gradeCategoryId: number
  name: string
  maxScore: number
  order: number
}

export interface GradeRosterRow {
  enrollmentId: number
  firstName: string
  lastName: string
  motherLastName: string | null
  sex: string | null
}

/** `${enrollmentId}|${gradeItemId}` → score */
export type GradeRecords = Record<string, number>

export interface GradeSheetData {
  categories: GradeCategoryRow[]
  items: GradeItemRow[]
  roster: GradeRosterRow[]
  records: GradeRecords
}

export interface GradeUpsert {
  enrollmentId: number
  gradeItemId: number
  score: number
}

export interface GradeDelete {
  enrollmentId: number
  gradeItemId: number
}

export function gradeKey(enrollmentId: number, gradeItemId: number): string {
  return `${enrollmentId}|${gradeItemId}`
}
