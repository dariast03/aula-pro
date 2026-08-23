"use client"

import { Search, X } from "lucide-react"
import { useCallback, useEffect, useRef, useState } from "react"
import type { ChangeEvent } from "react"

import type { DataGridTableInstance } from "@/components/reui/data-grid/data-grid"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"

export interface DataGridSearchFilterProps<TData extends object> {
  table: DataGridTableInstance<TData>
  className?: string
  placeholder?: string
  showClearButton?: boolean
  onChange?: (value: string) => void
  value?: string
  /**
   * Debounce ms before pushing the typed value into table state. The
   * input reflects keystrokes immediately; only the call to
   * `table.setGlobalFilter` (and the supplied `onChange`) is delayed.
   * Useful for client-side filtering of larger fully-loaded datasets
   * (e.g. 1k+ rows) where each keystroke would otherwise re-walk the
   * row model synchronously.
   *
   * Only applies in uncontrolled mode (when neither `value` nor
   * `onChange` is supplied). In controlled mode, debounce in the
   * consumer's `onChange` instead.
   *
   * @default 0
   */
  debounceMs?: number
}

/**
 * Search/filter input wired to the table's global filter. Direct-prop
 * primitive: pass the table instance explicitly.
 */
export function DataGridSearchFilter<TData extends object>({
  table,
  className,
  placeholder = "Search...",
  showClearButton = true,
  onChange,
  value,
  debounceMs = 0,
}: DataGridSearchFilterProps<TData>) {
  const isControlled = value !== undefined

  const tableState = table.state
  const tableGlobalFilter = tableState.globalFilter
  const globalFilterValue = typeof tableGlobalFilter === "string" ? tableGlobalFilter : ""

  const debounceEnabled = !isControlled && debounceMs > 0

  const [pendingValue, setPendingValue] = useState<string>(globalFilterValue)

  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current)
      debounceTimerRef.current = null
    }
    if (!debounceEnabled) return
    setPendingValue(globalFilterValue)
  }, [globalFilterValue, debounceEnabled])

  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current)
    }
  }, [])

  const currentValue = isControlled ? value : debounceEnabled ? pendingValue : globalFilterValue

  const handleClear = useCallback(() => {
    const emptyValue = ""
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current)
      debounceTimerRef.current = null
    }
    // Controlled mode: the consumer owns the filter state (URL sync).
    if (!isControlled) table.setGlobalFilter(emptyValue)
    onChange?.(emptyValue)
  }, [table, onChange, debounceEnabled, isControlled])

  const handleChange = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => {
      const newValue = event.target.value

      // Controlled mode: the consumer owns the filter state (URL sync,
      // server queries). Only report the keystroke.
      if (isControlled) {
        onChange?.(newValue)
        return
      }

      if (!debounceEnabled) {
        table.setGlobalFilter(newValue)
        onChange?.(newValue)
        return
      }

      setPendingValue(newValue)
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current)
      debounceTimerRef.current = setTimeout(() => {
        debounceTimerRef.current = null
        table.setGlobalFilter(newValue)
        onChange?.(newValue)
      }, debounceMs)
    },
    [table, onChange, debounceEnabled, debounceMs, isControlled]
  )

  const hasValue = currentValue.length > 0

  return (
    <div className={cn("relative flex flex-1 items-center", className)} role="search">
      <Search className="absolute left-3 h-4 w-4 text-muted-foreground" aria-hidden="true" />
      <Input
        placeholder={placeholder}
        value={currentValue}
        onChange={handleChange}
        className="pr-9 pl-9"
        aria-label="Search table"
      />
      {hasValue && showClearButton && (
        <Button
          variant="ghost"
          size="sm"
          onClick={handleClear}
          className="absolute right-1 h-7 w-7 p-0 hover:bg-muted"
          type="button"
          aria-label="Clear search"
        >
          <X className="h-3 w-3" aria-hidden="true" />
          <span className="sr-only">Clear search</span>
        </Button>
      )}
    </div>
  )
}

DataGridSearchFilter.displayName = "DataGridSearchFilter"
