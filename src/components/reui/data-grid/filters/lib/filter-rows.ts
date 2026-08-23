import type { Row, Table } from "@tanstack/react-table"

/**
 * Get filtered rows excluding a specific column's filter.
 * Useful when generating options for a column - we want to see options that
 * exist in the filtered dataset (from other filters) but not be limited by the
 * current column's own filter.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function getFilteredRowsExcludingColumn(
  table: Table<any, any>,
  coreRows: Array<Row<any, any>>,
  excludeColumnId: string,
  columnFilters: Array<{ id: string; value: unknown }>,
  globalFilter: unknown
): Array<Row<any, any>> {
  const otherFilters = columnFilters.filter((filter) => filter.id !== excludeColumnId)

  if (otherFilters.length === 0 && !globalFilter) {
    return coreRows
  }

  // Set of real column ids (leaf columns, including hidden accessor columns).
  const columnIds = new Set(table.getAllLeafColumns().map((c) => c.id))

  return coreRows.filter((row) => {
    for (const filter of otherFilters) {
      if (!columnIds.has(filter.id)) continue

      const column = table.getColumn(filter.id)
      if (!column) continue

      const filterFn = column.columnDef.filterFn || "extended"

      if (typeof filterFn === "string") {
        const fn = column.getFilterFn()
        if (fn && typeof fn === "function") {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          if (!fn(row, filter.id, filter.value, (() => {}) as any)) {
            return false
          }
        }
      } else if (typeof filterFn === "function") {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        if (!filterFn(row, filter.id, filter.value, (() => {}) as any)) {
          return false
        }
      }
    }

    if (globalFilter) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const globalFilterFn = (table.options as any).globalFilterFn
      if (globalFilterFn && typeof globalFilterFn === "function") {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        if (!globalFilterFn(row, "global", globalFilter, (() => {}) as any)) {
          return false
        }
      }
    }

    return true
  })
}
