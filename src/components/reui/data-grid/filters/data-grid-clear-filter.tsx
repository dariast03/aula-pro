"use client"

import { X } from "lucide-react"

import type { DataGridTableInstance } from "@/components/reui/data-grid/data-grid"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

export interface DataGridClearFilterProps<TData extends object> {
  table: DataGridTableInstance<TData>
  className?: string
  children?: React.ReactNode
  /**
   * Controlled mode: whether any filter is active. When provided, the
   * component ignores `table.state` and renders based on this value —
   * for server-driven filters whose state lives in URL/query params.
   */
  hasFilter?: boolean
  /**
   * Controlled mode: fired on click to clear the filters. When provided,
   * the component does not touch `table` state.
   */
  onClear?: () => void
}

export function DataGridClearFilter<TData extends object>({
  table,
  className,
  children,
  hasFilter: controlledHasFilter,
  onClear,
}: DataGridClearFilterProps<TData>) {
  const isControlled = controlledHasFilter !== undefined

  const { globalFilter, columnFilters } = table.state
  const hasFilter = isControlled
    ? controlledHasFilter
    : Boolean(globalFilter) || columnFilters.length > 0

  if (!hasFilter) return null

  const handleClear = () => {
    if (isControlled) {
      onClear?.()
      return
    }
    table.resetGlobalFilter()
    table.resetColumnFilters()
  }

  return (
    <Button
      variant="ghost"
      size="sm"
      className={cn("h-8 gap-1.5 text-muted-foreground", className)}
      onClick={handleClear}
      type="button"
    >
      <X className="size-3.5" aria-hidden="true" />
      {children ?? "Clear filters"}
    </Button>
  )
}

DataGridClearFilter.displayName = "DataGridClearFilter"
