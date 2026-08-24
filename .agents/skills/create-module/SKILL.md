---
name: create-module
description: Scaffold a new feature module in src/modules following this project's module architecture — components/hooks/lib/pages folders, a public barrel index.ts, and a route file that ONLY imports the module page (no logic in routes). Optionally scaffolds a table feature (components/table with columns/actions factory). Use whenever the user asks to create a new module, feature, section, screen, or CRUD in this app, or says things like "scaffold a module", "add a page for X", "crear un módulo", "create the table for X". Do NOT use for editing an existing module, adding shared components, or building a component inside an already-created module.
---

# Create Module

Every feature in this app is a module under `src/modules/<module>/`, and every route is just an import of that module's page. Routes carry no logic, state, or markup.

## 1. Layout

Module name: kebab-case, singular domain (e.g. `calificaciones`, `settings`, `dashboard`). Create exactly:

```
src/modules/<module>/
├── index.ts               # public barrel
├── pages/index.tsx        # <ModuleName>Page
├── components/            # module components (subfeatures)
├── hooks/                 # data fetching, state
└── lib/                   # types, pure logic, utils
```

If the feature is a list/CRUD, add a table feature under `components/table/` (section 5).

## 2. Barrel (index.ts)

Export the module's public surface — what other modules and routes are allowed to import:

```ts
export { ModuleNamePage } from "./pages"
export { ModuleNameTable, getModuleNameColumns, ModuleNameRowActions } from "./components/table"
```

Keep internal files (lib, hooks) exported only when another module legitimately needs them.

## 3. Page (pages/index.tsx)

Compose a header and the feature's content. No business logic, no data fetching here:

```tsx
import { ModuleNameTable } from "../components/table"

export function ModuleNamePage() {
  return (
    <div className="flex flex-1 flex-col gap-6 p-6">
      <div>
        <h1 className="text-2xl font-bold">Module Title</h1>
        <p className="text-muted-foreground">Short description.</p>
      </div>
      <ModuleNameTable />
    </div>
  )
}
```

## 4. Route (src/routes/<module>.tsx)

Routes only import the page. Nothing else — no state, no layout, no data, no markup:

```tsx
import { createFileRoute } from "@tanstack/react-router"

import { ModuleNamePage } from "@/modules/<module>/pages"

export const Route = createFileRoute("/<module>")({
  component: ModuleNamePage,
})
```

### If the module has sub-routes (layout + children)

Use a folder. Layout goes in `route.tsx` inside the folder — never as a sibling with dot-notation:

```
src/routes/<module>/
├── index.tsx            → /<module>/ (list page)
└── $itemId/
    ├── route.tsx        → /<module>/$itemId (layout, Outlet)
    ├── index.tsx        → /<module>/$itemId/ (overview)
    ├── attendance.tsx   → /<module>/$itemId/attendance
    └── settings.tsx     → /<module>/$itemId/settings
```

Layout file (`src/routes/<module>/$itemId/route.tsx`):

```tsx
import { createFileRoute, Outlet } from "@tanstack/react-router"
import { ModuleItemLayout } from "@/modules/<module>/components/module-item-layout"

export const Route = createFileRoute("/<module>/$itemId")({
  component: ModuleItemLayoutRoute,
})

function ModuleItemLayoutRoute() {
  return (
    <ModuleItemLayout>
      <Outlet />
    </ModuleItemLayout>
  )
}
```

Child file (`src/routes/<module>/$itemId/attendance.tsx`):

```tsx
import { createFileRoute } from "@tanstack/react-router"
import { ModuleItemAttendancePage } from "@/modules/<module>/pages"

export const Route = createFileRoute("/<module>/$itemId/attendance")({
  component: ModuleItemAttendancePage,
})
```

**Never do this:**
- `$itemId.attendance.tsx` (dot-notation flat files)
- `$itemId.tsx` as layout alongside `$itemId/` folder (naming conflict)

## 5. Table feature (for list/CRUD modules)

Load the `reui-data-grid` skill for grid details, filters, and the copy-from-qranza workflow. Reference the full live example at `C:\Users\Dante\Developer\qranza-pos\apps\saas\modules\catalog\categories\index\`.

```
src/modules/<module>/components/table/
├── index.ts       # barrel: table, columns factory, actions
├── table.tsx      # <ModuleNameTable />: useTable + DataGrid + filters + pagination
├── columns.tsx    # getModuleNameColumns(ctx): ColumnDef[]
└── actions.tsx    # per-row actions
```

Barrel:

```ts
export { ModuleNameTable } from "./table"
export { getModuleNameColumns } from "./columns"
export { ModuleNameRowActions } from "./actions"
```

Columns are always a factory receiving context — never a global constant with hidden closures:

```tsx
import type { ColumnDef } from "@tanstack/react-table"

import type { DataGridFeatures } from "@/components/reui/data-grid/data-grid"
import type { ModuleNameItem } from "../../lib/types"
import { ModuleNameRowActions } from "./actions"

export interface ModuleNameColumnsContext {
  // t: translations; loading ids; callback deps; etc.
}

export function getModuleNameColumns(
  ctx: ModuleNameColumnsContext
): ColumnDef<DataGridFeatures, ModuleNameItem>[] {
  return [
    {
      accessorKey: "name",
      id: "name",
      header: "Name",
    },
    {
      id: "actions",
      cell: ({ row }) => <ModuleNameRowActions row={row.original} />,
    },
  ]
}
```

Table skeleton (`useTable` from `@tanstack/react-table` with the reui `dataGridFeatures` bundle):

```tsx
import { useTable } from "@tanstack/react-table"
import { useMemo } from "react"

import {
  DataGrid,
  DataGridContainer,
  dataGridFeatures,
  type DataGridFeatures,
} from "@/components/reui/data-grid/data-grid"
import { DataGridPagination } from "@/components/reui/data-grid/data-grid-pagination"
import { DataGridScrollArea } from "@/components/reui/data-grid/data-grid-scroll-area"
import { DataGridTable } from "@/components/reui/data-grid/data-grid-table"

import { getModuleNameColumns } from "./columns"

export function ModuleNameTable() {
  const columns = useMemo(() => getModuleNameColumns({}), [])

  const table = useTable<DataGridFeatures, ModuleNameItem>({
    features: dataGridFeatures,
    columns,
    data, // from a hook in ../../hooks
    getRowId: (row) => row.id,
    // server-side: manualPagination + manualSorting, rowCount = total
  })

  return (
    <DataGrid table={table}>
      <DataGridContainer>
        <DataGridScrollArea>
          <DataGridTable />
        </DataGridScrollArea>
      </DataGridContainer>
      <DataGridPagination />
    </DataGrid>
  )
}
```

## 6. Verification

- `bun run typecheck` — no type errors
- `bun run lint` / `bun run format` — clean, formatted
- The route file must contain ONLY the `createFileRoute` + page import.