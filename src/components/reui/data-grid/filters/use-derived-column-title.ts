import type { Column } from "@tanstack/react-table"
import { useMemo } from "react"

import type { DataGridFeatures } from "@/components/reui/data-grid/data-grid"
import { getColumnHeaderLabel } from "@/components/reui/data-grid/data-grid"

import { formatLabel } from "./lib/format"

/**
 * Derive the title for a column filter component.
 * Priority: explicit `title` prop, then `column.columnDef.meta.label`,
 * then `getColumnHeaderLabel(column)`, then a formatted fallback id.
 */
export function useDerivedColumnTitle<TData extends object, TValue>(
  column: Column<DataGridFeatures, TData, TValue> | undefined,
  accessorKey: string,
  title?: string
): string {
  return useMemo(() => {
    if (title) return title
    if (column) {
      const label = column.columnDef.meta?.label
      if (typeof label === "string") return label
      return getColumnHeaderLabel(column)
    }
    return formatLabel(accessorKey)
  }, [title, column, accessorKey])
}
