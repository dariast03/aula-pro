# DB Queries — sqlite-proxy join limitation

## The rule

**NEVER use `.innerJoin()`, `.leftJoin()`, or any drizzle join in queries.** Run separate single-table queries and merge in JS.

## Why

The app uses `tauri-plugin-libsql-api` with drizzle's `sqlite-proxy` driver. The flow is:

1. Drizzle generates SQL with joins (e.g. `SELECT courses.name, course_categories.name, periods.name FROM courses LEFT JOIN ... INNER JOIN ...`)
2. The Rust plugin executes the SQL and returns rows as **objects keyed by column name** (using an `IndexMap`)
3. When multiple selected columns produce the same SQL column name (e.g. `name` exists in `courses`, `course_categories`, AND `periods`), the IndexMap **overwrites** duplicates — you get 6 unique keys instead of 8 columns
4. `Object.values(row)` in the JS proxy returns **6 values instead of 8**
5. Drizzle maps by **position** → every field after the first collision gets the **wrong value**

### Example of the corruption

```sql
-- Drizzle generates this SQL (3 columns called "name"):
SELECT "courses"."name", "course_categories"."name", "periods"."name", "courses"."period_id", "courses"."created_at"
```

The Rust IndexMap collapses to `{ "name": <periods.name>, "period_id": ..., "created_at": ... }` (3 entries).

`Object.values()` → `[periods.name, period_id, created_at]` (3 values).

Drizzle expects 5 values (by select field count). Mapping by position:

```
courses.name            ← gets periods.name          ❌
course_categories.name  ← gets period_id             ❌ (shows a number)
periods.name            ← gets created_at            ❌ (shows a datetime)
courses.period_id       ← gets undefined             ❌ (shows null)
courses.created_at      ← gets undefined             ❌
```

This is silent — no error is thrown, the data is just wrong.

## The pattern

```ts
// ❌ NEVER
const rows = await db
  .select({
    name: courses.name,
    categoryName: courseCategories.name,
    periodName: periods.name,
  })
  .from(courses)
  .leftJoin(courseCategories, eq(courses.courseCategoryId, courseCategories.id))
  .innerJoin(periods, eq(courses.periodId, periods.id))

// ✅ ALWAYS — single-table queries, merge in JS
const courseRows = await db
  .select({ id: courses.id, name: courses.name, courseCategoryId: courses.courseCategoryId, periodId: courses.periodId })
  .from(courses)
  .where(eq(courses.periodId, periodId))

const categoryRows = await db
  .select({ id: courseCategories.id, name: courseCategories.name })
  .from(courseCategories)
  .where(eq(courseCategories.tenantId, tenantId))

const periodRows = await db
  .select({ id: periods.id, name: periods.name })
  .from(periods)
  .where(eq(periods.tenantId, tenantId))

const categoryMap = new Map(categoryRows.map(c => [c.id, c.name]))
const periodMap = new Map(periodRows.map(p => [p.id, p.name]))

return courseRows.map(course => ({
  ...course,
  categoryName: categoryMap.get(course.courseCategoryId) ?? null,
  periodName: periodMap.get(course.periodId) ?? null,
}))
```

## When to worry

Any query with `.leftJoin()`, `.innerJoin()`, or any `.join()` call. Single-table queries (even with `where`, `orderBy`, `limit`) are always safe.

## Real example

See `src/modules/courses/lib/api.ts` — every query in the module follows the single-table + merge pattern. `listCourses`, `getCourse`, `listEnrollments`, and `listAttendanceEntries` all fetch related data in separate queries and merge with Maps.

## Soft delete convention

Tables with `deleted_at` use soft delete: `deletedAt: new Date().toISOString()` to archive, `null` to restore. Lists filter `isNull(table.deletedAt)` by default. Never hard-delete.
