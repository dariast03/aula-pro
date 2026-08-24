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

| Need          | Tool                                                    |
| ------------- | ------------------------------------------------------- |
| Tables        | TanStack Table v9                                       |
| Forms         | TanStack Form                                           |
| UI components | shadcn (`@/components/ui`) / reui (`@/components/reui`) |
| Routing       | TanStack Router (file-based)                            |

Don't invent alternatives: if something is missing, that's a new issue/dependency, not a different pattern.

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
