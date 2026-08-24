# AGENTS.md — aula-pro

School management desktop app (Tauri v2). TanStack Start + React 19 + Vite, Tailwind v4, Drizzle ORM on local SQLite (libsql), strict TypeScript. Lint with oxlint, format with oxfmt.

## Commands

**Package manager is [bun](https://bun.sh). Never use `npm`/`npx`/`package-lock.json` — use `bun install`, `bun add`, `bunx`.**

- `bun run dev` — development (port 3000)
- `bun run typecheck` / `bun run lint` / `bun run format` — verification
- `bun run test` — vitest

## Architecture

All feature code lives in modules under `src/modules`. Each module is organized as:

```
src/modules/<module>/
├── components/   # module components
├── hooks/        # hooks (data fetching, state)
├── lib/          # pure logic, types, utils
└── pages/        # pages the module exports
```

- `src/modules/shared` — shared across modules (components, hooks, common types).
- `src/components/ui` — shadcn components. `src/components/reui` — reui components (includes `data-grid`).
- `src/lib/db` — Drizzle client and schema.
- `hucre` — XLSX/CSV read & write.

### Routes rule (mandatory)

Files in `src/routes` ONLY import a page from a module. Zero logic, state, or markup in routes:

```tsx
import { CalificacionesPage } from "@/modules/calificaciones/pages"

export const Route = createFileRoute("/calificaciones")({
  component: CalificacionesPage,
})
```

If a route needs anything more than that, it belongs to the module, not the route.

### Route file structure

**Leaf routes** (no children) → flat file:

```
src/routes/grades.tsx          → /grades
src/routes/students.tsx        → /students
```

**Routes with children** → folder + `route.tsx` for layout:

```
src/routes/courses/
├── index.tsx                  → /courses/
└── $courseId/
    ├── route.tsx              → /courses/$courseId (layout, Outlet)
    ├── index.tsx              → /courses/$courseId/
    ├── attendance.tsx         → /courses/$courseId/attendance
    ├── grades.tsx             → /courses/$courseId/grades
```

**Never do:**

- Dot-notation flat files for children (`$courseId.attendance.tsx`)
- Layout as sibling of folder (`$courseId.tsx` next to `$courseId/`)

### Table structure

Tables use TanStack Table v9. Follow this feature structure (full reference and live example: `C:\Users\Dante\Developer\qranza-pos\apps\saas\modules\catalog\categories\index\`):

```
<feature>/
├── index.ts               # barrel: exports page + table + public hooks
├── pages/index.tsx        # page: composes header/layout + table
└── components/
    └── table/
        ├── index.ts       # table barrel
        ├── table.tsx      # <FeatureTable />: useTable + DataGrid + filters/pagination
        ├── columns.tsx    # getFeatureColumns(ctx): ColumnDef[]
        └── actions.tsx    # row actions
```

- The grid is built with the components from `@/components/reui/data-grid`.
- Columns are a factory function that receives context (translations, state), never global constants with hidden closures.

## Stack conventions

| Need          | Tool                                                     |
| ------------- | -------------------------------------------------------- |
| Tables        | TanStack Table v9                                        |
| Forms         | TanStack Form                                            |
| UI components | shadcn (`@/components/ui`) / reui (`@/components/reui`)  |
| Routing       | TanStack Router (file-based)                             |
| DB queries    | **Single-table queries + merge en JS** (ver regla abajo) |

Don't invent alternatives: if something is missing, that's a new issue/dependency, not a different pattern.

### DB queries rule (critical — sqlite-proxy join limitation)

**NEVER use `.innerJoin()`, `.leftJoin()`, or any drizzle join in queries.** The `tauri-plugin-libsql-api` returns results as objects keyed by column name. When a JOIN produces columns with the same name across tables (e.g. `name` in `courses`, `course_categories`, and `periods`), the Rust plugin's IndexMap overwrites duplicates → `Object.values()` returns fewer values → drizzle's positional mapping shifts → all fields get wrong data silently.

**Instead: separate single-table queries + merge in JS with `Map`s.**

```ts
// ❌ NEVER — join produces duplicate "name" columns → data shifts
const rows = await db
  .select({ name: courses.name, categoryName: courseCategories.name, periodName: periods.name })
  .from(courses)
  .leftJoin(courseCategories, eq(...))
  .innerJoin(periods, eq(...))

// ✅ ALWAYS — single-table queries, merge in JS
const courseRows = await db.select({ id, name, courseCategoryId, periodId }).from(courses).where(...)
const categoryRows = await db.select({ id, name }).from(courseCategories).where(...)
const periodRows = await db.select({ id, name }).from(periods).where(...)

const categoryMap = new Map(categoryRows.map(c => [c.id, c.name]))
const periodMap = new Map(periodRows.map(p => [p.id, p.name]))

return courseRows.map(c => ({
  ...c,
  categoryName: categoryMap.get(c.courseCategoryId) ?? null,
  periodName: periodMap.get(c.periodId) ?? null,
}))
```

For a real-world example see `src/modules/courses/lib/api.ts` (every query in the module follows this pattern).

## Skills

Before writing code in these areas, load the corresponding skill — they have docs, examples, and current patterns; this file doesn't duplicate that info:

- **tanstack-router-best-practices** — file-based routes, search params, data loading
- **tanstack-form** — forms, validation, typing
- **tanstack-query-best-practices** — server state, queries and mutations
- **shadcn** — add/compose shadcn and reui components
- **create-module** — scaffold a new module (structure, barrel, route, table feature)
- **reui-data-grid** — build tables with the reui data-grid (qranza examples, filters integration)
- **hucre** — XLSX/CSV import & export
- **db-schema** — Drizzle schema + migrations in this app
- **db-queries** — cómo hacer queries entre tablas (por qué NO usar joins, patrón merge en JS)
