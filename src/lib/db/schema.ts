import { sql } from "drizzle-orm"
import {
  type AnySQLiteColumn,
  index,
  integer,
  real,
  sqliteTable,
  text,
  uniqueIndex,
} from "drizzle-orm/sqlite-core"

const createdAt = () =>
  text("created_at")
    .notNull()
    .default(sql`(CURRENT_TIMESTAMP)`)

export const todos = sqliteTable("todos", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  title: text("title").notNull(),
  completed: integer("completed", { mode: "boolean" }).notNull().default(false),
  createdAt: createdAt(),
})

export type Todo = typeof todos.$inferSelect
export type NewTodo = typeof todos.$inferInsert

export const users = sqliteTable("user", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  email: text("email"),
  passwordHash: text("password_hash"),
  createdAt: createdAt(),
})

export type User = typeof users.$inferSelect
export type NewUser = typeof users.$inferInsert

export const tenants = sqliteTable("tenant", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  createdAt: createdAt(),
})

export type Tenant = typeof tenants.$inferSelect
export type NewTenant = typeof tenants.$inferInsert

export const tenantProfiles = sqliteTable("tenant_profile", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  tenantId: integer("tenant_id")
    .notNull()
    .references(() => tenants.id),
  legalName: text("legal_name"),
  logoUrl: text("logo_url"),
  address: text("address"),
  defaultDirectorName: text("default_director_name"),
  createdAt: createdAt(),
})

export type TenantProfile = typeof tenantProfiles.$inferSelect
export type NewTenantProfile = typeof tenantProfiles.$inferInsert

export type MembershipRole = "teacher" | "director" | "admin"

export const membershipRoleValues = {
  teacher: "teacher",
  director: "director",
  admin: "admin",
} as const satisfies Record<MembershipRole, MembershipRole>

export const memberships = sqliteTable(
  "membership",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id),
    tenantId: integer("tenant_id")
      .notNull()
      .references(() => tenants.id),
    role: text("role").$type<MembershipRole>().notNull(),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("memberships_user_tenant_uq").on(t.userId, t.tenantId)]
)

export type Membership = typeof memberships.$inferSelect
export type NewMembership = typeof memberships.$inferInsert

export const courseCategories = sqliteTable(
  "course_category",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    tenantId: integer("tenant_id")
      .notNull()
      .references(() => tenants.id),
    parentCategoryId: integer("parent_category_id").references(
      (): AnySQLiteColumn => courseCategories.id
    ),
    name: text("name").notNull(),
    color: text("color"),
    deletedAt: text("deleted_at"),
    createdAt: createdAt(),
  },
  (t) => [
    index("course_categories_tenant_idx").on(t.tenantId),
    uniqueIndex("course_categories_scope_name_uq").on(t.tenantId, t.parentCategoryId, t.name),
  ]
)

export type CourseCategory = typeof courseCategories.$inferSelect
export type NewCourseCategory = typeof courseCategories.$inferInsert

export const periods = sqliteTable(
  "period",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    tenantId: integer("tenant_id")
      .notNull()
      .references(() => tenants.id),
    name: text("name").notNull(),
    startDate: text("start_date").notNull(),
    endDate: text("end_date").notNull(),
    createdAt: createdAt(),
  },
  (t) => [
    index("periods_tenant_idx").on(t.tenantId),
    uniqueIndex("periods_tenant_name_uq").on(t.tenantId, t.name),
  ]
)

export type Period = typeof periods.$inferSelect
export type NewPeriod = typeof periods.$inferInsert

export const courses = sqliteTable(
  "course",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    tenantId: integer("tenant_id")
      .notNull()
      .references(() => tenants.id),
    courseCategoryId: integer("course_category_id").references(() => courseCategories.id),
    periodId: integer("period_id")
      .notNull()
      .references(() => periods.id),
    name: text("name").notNull(),
    deletedAt: text("deleted_at"),
    createdAt: createdAt(),
  },
  (t) => [
    index("courses_tenant_idx").on(t.tenantId),
    index("courses_period_idx").on(t.periodId),
    index("courses_category_idx").on(t.courseCategoryId),
  ]
)

export type Course = typeof courses.$inferSelect
export type NewCourse = typeof courses.$inferInsert

export const modules = sqliteTable(
  "module",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    courseId: integer("course_id")
      .notNull()
      .references(() => courses.id),
    name: text("name").notNull(),
    order: integer("order").notNull().default(0),
    deletedAt: text("deleted_at"),
    createdAt: createdAt(),
  },
  (t) => [
    index("modules_course_idx").on(t.courseId),
    uniqueIndex("modules_course_name_uq").on(t.courseId, t.name),
  ]
)

export type Module = typeof modules.$inferSelect
export type NewModule = typeof modules.$inferInsert

export const students = sqliteTable(
  "student",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    tenantId: integer("tenant_id")
      .notNull()
      .references(() => tenants.id),
    documentNumber: text("document_number"),
    rude: text("rude"),
    firstName: text("first_name").notNull(),
    lastName: text("last_name").notNull(),
    motherLastName: text("mother_last_name"),
    sex: text("sex"),
    deletedAt: text("deleted_at"),
    createdAt: createdAt(),
  },
  (t) => [
    index("students_tenant_idx").on(t.tenantId),
    uniqueIndex("students_tenant_document_uq").on(t.tenantId, t.documentNumber),
  ]
)

export type Student = typeof students.$inferSelect
export type NewStudent = typeof students.$inferInsert

export const enrollmentStatuses = sqliteTable(
  "enrollment_status",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    tenantId: integer("tenant_id")
      .notNull()
      .references(() => tenants.id),
    name: text("name").notNull(),
    createdAt: createdAt(),
  },
  (t) => [
    index("enrollment_statuses_tenant_idx").on(t.tenantId),
    uniqueIndex("enrollment_statuses_tenant_name_uq").on(t.tenantId, t.name),
  ]
)

export type EnrollmentStatus = typeof enrollmentStatuses.$inferSelect
export type NewEnrollmentStatus = typeof enrollmentStatuses.$inferInsert

export const enrollments = sqliteTable(
  "enrollment",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    studentId: integer("student_id")
      .notNull()
      .references(() => students.id),
    courseId: integer("course_id")
      .notNull()
      .references(() => courses.id),
    enrollmentStatusId: integer("enrollment_status_id")
      .notNull()
      .references(() => enrollmentStatuses.id),
    createdAt: createdAt(),
  },
  (t) => [
    uniqueIndex("enrollments_student_course_uq").on(t.studentId, t.courseId),
    index("enrollments_course_idx").on(t.courseId),
    index("enrollments_student_idx").on(t.studentId),
  ]
)

export type Enrollment = typeof enrollments.$inferSelect
export type NewEnrollment = typeof enrollments.$inferInsert

export const attendanceStatuses = sqliteTable(
  "attendance_status",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    tenantId: integer("tenant_id")
      .notNull()
      .references(() => tenants.id),
    name: text("name").notNull(),
    shortName: text("short_name"),
    color: text("color"),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: createdAt(),
  },
  (t) => [
    index("attendance_statuses_tenant_idx").on(t.tenantId),
    uniqueIndex("attendance_statuses_tenant_name_uq").on(t.tenantId, t.name),
  ]
)

export type AttendanceStatus = typeof attendanceStatuses.$inferSelect
export type NewAttendanceStatus = typeof attendanceStatuses.$inferInsert

export const attendanceRecords = sqliteTable(
  "attendance_record",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    enrollmentId: integer("enrollment_id")
      .notNull()
      .references(() => enrollments.id),
    date: text("date").notNull(),
    attendanceStatusId: integer("attendance_status_id")
      .notNull()
      .references(() => attendanceStatuses.id),
    createdAt: createdAt(),
  },
  (t) => [
    uniqueIndex("attendance_records_enrollment_date_uq").on(t.enrollmentId, t.date),
    index("attendance_records_enrollment_idx").on(t.enrollmentId),
  ]
)

export type AttendanceRecord = typeof attendanceRecords.$inferSelect
export type NewAttendanceRecord = typeof attendanceRecords.$inferInsert

export const gradeCategories = sqliteTable(
  "grade_category",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    moduleId: integer("module_id")
      .notNull()
      .references(() => modules.id),
    parentCategoryId: integer("parent_category_id").references(
      (): AnySQLiteColumn => gradeCategories.id
    ),
    name: text("name").notNull(),
    maxScore: integer("max_score").notNull(),
    aggregationMethod: text("aggregation_method").$type<"AVERAGE" | "SUM">().notNull(),
    order: integer("order").notNull().default(0),
    createdAt: createdAt(),
  },
  (t) => [
    index("grade_categories_module_idx").on(t.moduleId),
    index("grade_categories_parent_idx").on(t.parentCategoryId),
  ]
)

export type GradeCategory = typeof gradeCategories.$inferSelect
export type NewGradeCategory = typeof gradeCategories.$inferInsert

export const gradeItems = sqliteTable(
  "grade_item",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    moduleId: integer("module_id")
      .notNull()
      .references(() => modules.id),
    gradeCategoryId: integer("grade_category_id")
      .notNull()
      .references(() => gradeCategories.id),
    name: text("name").notNull(),
    maxScore: integer("max_score").notNull(),
    order: integer("order").notNull().default(0),
    createdAt: createdAt(),
  },
  (t) => [
    index("grade_items_module_idx").on(t.moduleId),
    index("grade_items_category_idx").on(t.gradeCategoryId),
  ]
)

export type GradeItem = typeof gradeItems.$inferSelect
export type NewGradeItem = typeof gradeItems.$inferInsert

export const grades = sqliteTable(
  "grade",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    enrollmentId: integer("enrollment_id")
      .notNull()
      .references(() => enrollments.id),
    gradeItemId: integer("grade_item_id")
      .notNull()
      .references(() => gradeItems.id),
    score: real("score").notNull(),
    createdAt: createdAt(),
  },
  (t) => [
    uniqueIndex("grades_enrollment_item_uq").on(t.enrollmentId, t.gradeItemId),
    index("grades_enrollment_idx").on(t.enrollmentId),
    index("grades_item_idx").on(t.gradeItemId),
  ]
)

export type Grade = typeof grades.$inferSelect
export type NewGrade = typeof grades.$inferInsert

export const appSettings = sqliteTable("app_settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
})

export type AppSetting = typeof appSettings.$inferSelect
export type NewAppSetting = typeof appSettings.$inferInsert

export const ACTIVE_PERIOD_SETTING_KEY = "active_period_id"

export const DEFAULT_ENROLLMENT_STATUS_NAMES = [
  "Activo",
  "Promovido",
  "Reprobado",
  "No Incorporado",
] as const

export const DEFAULT_ATTENDANCE_STATUSES = [
  { name: "Presente", shortName: "P", color: "#22c55e", sortOrder: 0 },
  { name: "Falta", shortName: "F", color: "#ef4444", sortOrder: 1 },
  { name: "Retraso", shortName: "R", color: "#f59e0b", sortOrder: 2 },
  { name: "Licencia", shortName: "L", color: "#3b82f6", sortOrder: 3 },
] as const
