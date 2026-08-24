---
name: reui-data-grid
description: Build feature tables with the reui data-grid (TanStack Table v9 with the dataGridFeatures bundle) — the useTable + DataGrid composition, column factories, row actions, pagination, and the filter components (search, faceted, date, slider, clear). Use whenever building, modifying, or debugging any table/grid in this app, or when wiring filters into a table. Also covers copying the filter components from the qranza-pos reference project into aula-pro's reui data-grid and verifying they integrate. Reference for many live table examples: qranza-pos.
---

# ReUI Data Grid

The app's grid is a reui wrapper around TanStack Table v9. It lives in `src/components/reui/data-grid/` and mirrors the grid in `qranza-pos` (`C:\Users\Dante\Developer\qranza-pos\packages\ui\components\reui\data-grid\`).

## Core concepts

- v9 requires each table to declare its features up front. Always pass `features: dataGridFeatures` to `useTable` — it registers visibility, sorting, filtering, pagination, expansion, pinning, etc. Some render paths (e.g. `row.getVisibleCells()`) don't work without it.
- `useTable` comes from `@tanstack/react-table`. The grid components take the `table` instance via props or the `DataGrid` context.
- Import every grid piece by direct file path (there is no barrel in the data-grid folder):
  - `@/components/reui/data-grid/data-grid` → `DataGrid`, `DataGridContainer`, `dataGridFeatures`, type `DataGridFeatures`, type `DataGridTableInstance`
  - `@/components/reui/data-grid/data-grid-table` → `DataGridTable`
  - `@/components/reui/data-grid/data-grid-scroll-area` → `DataGridScrollArea`
  - `@/components/reui/data-grid/data-grid-pagination` → `DataGridPagination`
  - `@/components/reui/data-grid/data-grid-column-header` → `DataGridColumnHeader`

## Table composition

```tsx
const table = useTable<DataGridFeatures, Item>({
  features: dataGridFeatures,
  columns,              // getItemColumns(ctx)
  data,                 // from a hook in the module's hooks/
  rowCount: total,      // for server-side pagination
  getRowId: (row) => row.id,
  manualPagination: true,
  manualSorting: true,
  state: { pagination, sorting },
  onPaginationChange: ...,
  onSortingChange: ...,
})

return (
  <DataGrid table={table} recordCount={total} isLoading={isLoading}>
    <DataGridContainer>
      <DataGridScrollArea>
        <DataGridTable />
      </DataGridScrollArea>
    </DataGridContainer>
    <DataGridPagination />
  </DataGrid>
)
```

Server-side state is the norm: sync search/sort/pagination to URL search params or a hook, and drive the query from them. See the live example for the full pattern (debounced search, pagination, sorting): `C:\Users\Dante\Developer\qranza-pos\apps\saas\modules\catalog\categories\index\components\table\table.tsx`.

## Columns and actions

- Columns are a factory `getItemColumns(ctx): ColumnDef<DataGridFeatures, Item>[]` receiving context (translations, loading sets, callbacks) — never a global constant.
- Use `DataGridColumnHeader` in the `header` of sortable columns.
- Row actions live in `actions.tsx` (`<ItemRowActions row={row.original} />`) and are wired as a column with `id: "actions"`.

## Filters

Filter components come from the `filters/` subfolder. In qranza they are:

- `DataGridSearchFilter` — global search input wired to `table.setGlobalFilter` (controlled via `value`/`onChange`, or uncontrolled).
- `DataGridFacetedFilter` — multi-select filter with options + counts, dropdown UI.
- `DataGridDateFilter` — column date-range filter.
- `DataGridSliderFilter` — numeric range filter.
- `DataGridClearFilter` — resets all active filters; takes `hasFilter` + `onClear`.

Filters take the `table` instance (or a `Column` for column filters) and live alongside the table controls:

```tsx
<DataGridSearchFilter table={table} value={search} onChange={setSearch} placeholder="Search..." />
<DataGridFacetedFilter title="Status" options={options} value={selected} onValueChange={setSelected} multiple />
<DataGridClearFilter table={table} hasFilter={search.length > 0} onClear={clearAll} />
```

Feature prerequisites for filters are already in `dataGridFeatures` (`columnFilteringFeature` before `globalFilteringFeature`). Server-driven tables still use these components for the UI and push the value into their own query via `onChange`/`onValueChange`.

## Copying the filters from qranza

aula-pro's `data-grid` folder currently has NO `filters/` directory. When a table needs filters, copy them from qranza and adapt the imports:

1. Copy `C:\Users\Dante\Developer\qranza-pos\packages\ui\components\reui\data-grid\filters\` → `src/components/reui/data-grid/filters/`.
2. Rewrite qranza's package-relative imports to aula-pro aliases:

   | qranza import | aula-pro import |
   | --- | --- |
   | `../../../../components/button` | `@/components/ui/button` |
   | `../../../../components/input` | `@/components/ui/input` |
   | `../../../../components/calendar` | `@/components/ui/calendar` |
   | `../../../../components/popover` | `@/components/ui/popover` |
   | `../../../../components/separator` | `@/components/ui/separator` |
   | `../../../../components/slider` | `@/components/ui/slider` |
   | `../../../../components/reui/badge` | `@/components/reui/badge` |
   | `../../../../lib/index` | `@/lib/utils` (for `cn`) |
   | `../data-grid` | `@/components/reui/data-grid/data-grid` |

   Internal references inside the folder (`./lib/...`, `./types`, `./use-derived-column-title`, `./data-grid-*`) stay as relative imports.
3. Import filters by direct path, e.g. `@/components/reui/data-grid/filters/data-grid-search-filter` — do NOT create a barrel (matches the folder's convention).
4. Run `bun run format` (oxfmt) to normalize code style, then `bun run typecheck` and `bun run lint`.

Dependencies to confirm exist before wiring a filter: `@/components/ui/{button,input,popover,separator,slider,calendar}` and `@/components/reui/badge` (all present as of this writing). If a dependency is missing, that's a shadcn-add task, not a reason to inline a different component.

## Verification

- `bun run typecheck` — no type errors (pay attention to `DataGridTableInstance` generics in the filters).
- `bun run lint` / `bun run format` — clean.
- The table renders and filters interact with the query/pagination state without double-fetching.