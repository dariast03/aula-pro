"use client"

import type { Column } from "@tanstack/react-table"
import { XCircle } from "lucide-react"
import { useCallback, useMemo, useState } from "react"

import type { DataGridFeatures } from "@/components/reui/data-grid/data-grid"
import { Button } from "@/components/ui/button"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Separator } from "@/components/ui/separator"
import { Slider } from "@/components/ui/slider"
import { cn } from "@/lib/utils"

import { useDerivedColumnTitle } from "./use-derived-column-title"

export interface DataGridSliderFilterProps<TData extends object, TValue> {
  column?: Column<DataGridFeatures, TData, TValue>
  title?: string
  min: number
  max: number
  step?: number
  /** Label formatter for the shown value. */
  valueLabel?: (value: number) => string
  /** Callback fired when filter value changes. */
  onValueChange?: (value: [number, number] | undefined) => void
}

export function useDataGridSliderFilter<TData extends object, TValue>({
  column,
  min,
  max,
  onValueChange,
}: {
  column?: Column<DataGridFeatures, TData, TValue>
  min: number
  max: number
  onValueChange?: (value: [number, number] | undefined) => void
}) {
  const currentRaw = column?.getFilterValue()
  const currentRange: [number, number] =
    Array.isArray(currentRaw) && currentRaw.length === 2
      ? [Number(currentRaw[0]), Number(currentRaw[1])]
      : [min, max]

  const hasFilter = currentRange[0] !== min || currentRange[1] !== max

  const applyValue = useCallback(
    (value: [number, number]) => {
      if (!column) return
      const [from, to] = value
      const isDefault = from === min && to === max
      column.setFilterValue(isDefault ? undefined : [from, to])
      onValueChange?.(isDefault ? undefined : [from, to])
    },
    [column, min, max, onValueChange]
  )

  const reset = useCallback(() => {
    column?.setFilterValue(undefined)
    onValueChange?.(undefined)
  }, [column, onValueChange])

  return { currentRange, hasFilter, applyValue, reset }
}

export function DataGridSliderFilter<TData extends object, TValue>({
  column,
  title,
  min,
  max,
  step = 1,
  valueLabel,
  onValueChange,
}: DataGridSliderFilterProps<TData, TValue>) {
  const resolvedTitle = useDerivedColumnTitle(column, "Value", title)
  const [open, setOpen] = useState(false)
  const [pendingRange, setPendingRange] = useState<[number, number]>([min, max])

  const { currentRange, hasFilter, applyValue, reset } = useDataGridSliderFilter({
    column,
    min,
    max,
    onValueChange,
  })

  const formatValue = useCallback(
    (value: number) => (valueLabel ? valueLabel(value) : String(value)),
    [valueLabel]
  )

  const displayLabel = useMemo(() => {
    if (!hasFilter) return undefined
    return `${formatValue(currentRange[0])} – ${formatValue(currentRange[1])}`
  }, [hasFilter, currentRange, formatValue])

  const handleCommit = useCallback(() => {
    applyValue(pendingRange)
    setOpen(false)
  }, [applyValue, pendingRange])

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button
            variant="outline"
            size="sm"
            className={cn("h-8 border-dashed", hasFilter && "border-primary text-primary")}
          >
            <XCircle className={cn("size-4", hasFilter ? "opacity-100" : "opacity-50")} />
            {resolvedTitle}
            {displayLabel && (
              <>
                <Separator orientation="vertical" className="mx-2 h-4" />
                <span className="font-normal text-muted-foreground">{displayLabel}</span>
              </>
            )}
          </Button>
        }
      />
      <PopoverContent className="w-80" align="start">
        <div className="space-y-4 p-1">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium">{resolvedTitle}</span>
            {hasFilter && (
              <Button
                variant="ghost"
                size="sm"
                className="h-7 px-2 text-muted-foreground"
                onClick={reset}
              >
                Reset
              </Button>
            )}
          </div>
          <Slider
            value={pendingRange}
            onValueChange={(next) => {
              const values = typeof next === "number" ? [next, next] : [next[0], next[1]]
              setPendingRange([values[0], values[1]])
            }}
            min={min}
            max={max}
            step={step}
          />
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>{formatValue(currentRange[0])}</span>
            <span>{formatValue(currentRange[1])}</span>
          </div>
          <Button
            size="sm"
            className="w-full"
            onClick={handleCommit}
            disabled={pendingRange[0] === min && pendingRange[1] === max}
          >
            Apply
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  )
}
