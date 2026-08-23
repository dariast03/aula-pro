"use client"

import type { Column } from "@tanstack/react-table"
import { CalendarIcon, XCircle } from "lucide-react"
import { useCallback, useMemo, useState } from "react"
import type { DateRange } from "react-day-picker"

import { Badge } from "@/components/reui/badge"
import type { DataGridFeatures } from "@/components/reui/data-grid/data-grid"
import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Separator } from "@/components/ui/separator"
import { cn } from "@/lib/utils"

import { formatDate } from "./lib/format"
import { useDerivedColumnTitle } from "./use-derived-column-title"

export interface DataGridDateFilterProps<TData extends object, TValue> {
  column?: Column<DataGridFeatures, TData, TValue>
  title?: string
  /**
   * When true, writes a `[fromTimestamp, toTimestamp]` filter value.
   * When false, a single timestamp is written. Defaults to true.
   */
  range?: boolean
  /** Callback fired when filter value changes. */
  onValueChange?: (value: DateRange | Date | undefined) => void
}

export function useDataGridDateFilter<TData extends object, TValue>({
  column,
  range = true,
  onValueChange,
}: {
  column?: Column<DataGridFeatures, TData, TValue>
  range?: boolean
  onValueChange?: (value: DateRange | Date | undefined) => void
}) {
  const applyValue = useCallback(
    (value: DateRange | Date | undefined) => {
      if (!column) return

      if (!value) {
        column.setFilterValue(undefined)
        onValueChange?.(undefined)
        return
      }

      if (range && "from" in value) {
        const fromTimestamp = value.from?.getTime()
        const toTimestamp = value.to?.getTime()
        if (!fromTimestamp) {
          column.setFilterValue(undefined)
          onValueChange?.(undefined)
          return
        }
        const filterValue = toTimestamp ? [fromTimestamp, toTimestamp] : fromTimestamp
        column.setFilterValue(filterValue)
        onValueChange?.(value)
        return
      }

      const date = value as Date
      column.setFilterValue(date.getTime())
      onValueChange?.(date)
    },
    [column, range, onValueChange]
  )

  const reset = useCallback(() => {
    column?.setFilterValue(undefined)
    onValueChange?.(undefined)
  }, [column, onValueChange])

  return { applyValue, reset }
}

export function DataGridDateFilter<TData extends object, TValue>({
  column,
  title,
  range = true,
  onValueChange,
}: DataGridDateFilterProps<TData, TValue>) {
  const resolvedTitle = useDerivedColumnTitle(column, "Date", title)
  const [open, setOpen] = useState(false)

  const filterValue = column?.getFilterValue()
  const selection = useMemo(() => {
    if (!range) {
      if (filterValue != null && typeof filterValue === "number") {
        return { selectedRange: undefined, selectedDate: new Date(filterValue), hasFilter: true }
      }
      return { selectedRange: undefined, selectedDate: undefined, hasFilter: false }
    }
    if (Array.isArray(filterValue) && filterValue.length >= 1) {
      return {
        selectedRange: {
          from: new Date(Number(filterValue[0])),
          to: filterValue[1] ? new Date(Number(filterValue[1])) : undefined,
        } as DateRange | undefined,
        selectedDate: undefined,
        hasFilter: true,
      }
    }
    return { selectedRange: undefined, selectedDate: undefined, hasFilter: false }
  }, [range, filterValue])

  const { selectedRange, selectedDate, hasFilter } = selection

  const { applyValue, reset } = useDataGridDateFilter({ column, range, onValueChange })

  const handleClear = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation()
      reset()
    },
    [reset]
  )

  const displayLabel = useMemo(() => {
    if (!hasFilter) return undefined
    if (range && selectedRange?.from) {
      const from = formatDate(selectedRange.from)
      const to = selectedRange.to ? formatDate(selectedRange.to) : ""
      return to ? `${from} – ${to}` : `From ${from}`
    }
    if (!range && selectedDate) {
      return formatDate(selectedDate)
    }
    return undefined
  }, [hasFilter, range, selectedRange, selectedDate])

  return (
    <div className="flex items-center">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger
          render={
            <Button
              variant="outline"
              size="sm"
              className={cn("h-8 border-dashed", hasFilter && "border-primary text-primary")}
            >
              <CalendarIcon className="mr-2 size-4" />
              {resolvedTitle}
              {displayLabel && (
                <>
                  <Separator orientation="vertical" className="mx-2 h-4" />
                  <span className="font-normal text-muted-foreground">{displayLabel}</span>
                </>
              )}
              {hasFilter && (
                <div
                  role="button"
                  tabIndex={0}
                  aria-label={`Clear ${resolvedTitle} filter`}
                  onClick={handleClear}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault()
                      handleClear(e as unknown as React.MouseEvent)
                    }
                  }}
                  className="ml-1 rounded-sm opacity-70 transition-opacity hover:opacity-100 focus-visible:ring-1 focus-visible:ring-ring focus-visible:outline-none"
                >
                  <XCircle className="size-4" />
                </div>
              )}
            </Button>
          }
        />
        <PopoverContent className="w-auto p-0" align="start">
          {range ? (
            <Calendar
              mode="range"
              selected={selectedRange}
              onSelect={(value) => applyValue(value)}
              numberOfMonths={2}
            />
          ) : (
            <Calendar
              mode="single"
              selected={selectedDate as Date | undefined}
              onSelect={(value) => {
                applyValue(value)
                setOpen(false)
              }}
              numberOfMonths={1}
            />
          )}
          <div className="flex items-center justify-between border-t p-2">
            <Badge variant="secondary" className="rounded-sm px-1 font-normal">
              {range && hasFilter
                ? selectedRange?.to
                  ? `${formatDate(selectedRange.from)} – ${formatDate(selectedRange.to)}`
                  : `From ${formatDate(selectedRange?.from)}`
                : hasFilter
                  ? formatDate(selectedDate)
                  : "No date selected"}
            </Badge>
            <Button variant="ghost" size="sm" className="h-7 px-2" onClick={() => reset()}>
              Reset
            </Button>
          </div>
        </PopoverContent>
      </Popover>
    </div>
  )
}
