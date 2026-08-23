"use client"

import type { Column } from "@tanstack/react-table"
import { Check, PlusCircle, XCircle } from "lucide-react"
import { useCallback, useMemo, useState } from "react"

import { Badge } from "@/components/reui/badge"
import type { DataGridFeatures } from "@/components/reui/data-grid/data-grid"
import { Button } from "@/components/ui/button"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Separator } from "@/components/ui/separator"
import { cn } from "@/lib/utils"

import type { Option } from "./types"
import { useDerivedColumnTitle } from "./use-derived-column-title"

export interface DataGridFacetedFilterProps<TData extends object, TValue> {
  column?: Column<DataGridFeatures, TData, TValue>
  title?: string
  options: Option[]
  multiple?: boolean
  /**
   * Controlled selection value (server-driven mode). When provided, the
   * filter never touches the column and only reports through
   * `onValueChange`.
   */
  value?: string[]
  /** Callback fired when filter value changes. */
  onValueChange?: (value: string[] | undefined) => void
}

function getColumnFacetedSelectedValues<TData extends object, TValue>(
  column: Column<DataGridFeatures, TData, TValue> | undefined
): Set<string> {
  const columnFilterValue = column?.getFilterValue()
  if (
    columnFilterValue &&
    typeof columnFilterValue === "object" &&
    !Array.isArray(columnFilterValue) &&
    "value" in columnFilterValue
  ) {
    const filterValue = (columnFilterValue as { value: unknown }).value
    return new Set(Array.isArray(filterValue) ? filterValue : [String(filterValue)])
  }
  return new Set(Array.isArray(columnFilterValue) ? columnFilterValue : [])
}

export function useDataGridFacetedFilter<TData extends object, TValue>({
  column,
  value,
  onValueChange,
  multiple,
}: {
  column?: Column<DataGridFeatures, TData, TValue>
  /**
   * Controlled selection value. When provided, the hook never writes to
   * the column — it derives `selectedValues` from `value` and only
   * reports changes through `onValueChange`. This fits server-driven
   * filters (URL state, oRPC query) that live outside the table.
   */
  value?: string[]
  onValueChange?: (value: string[] | undefined) => void
  multiple?: boolean
}) {
  const isControlled = value !== undefined

  const selectedValues = useMemo(
    () => (isControlled ? new Set(value) : getColumnFacetedSelectedValues(column)),
    [isControlled, value, column]
  )

  const onItemSelect = useCallback(
    (option: Option, isSelected: boolean) => {
      const newSelectedValues = new Set(selectedValues)
      if (isSelected) {
        newSelectedValues.delete(option.value)
      } else {
        newSelectedValues.add(option.value)
      }
      const filterValues = Array.from(newSelectedValues)

      // Single-select semantics mirror the original: selecting a value
      // collapses the set to that value, but the trigger/UI treats it as a
      // multi-select pill list so options render identically.
      if (!multiple) {
        if (isSelected) {
          if (!isControlled) column?.setFilterValue(undefined)
          onValueChange?.(undefined)
        } else {
          if (!isControlled) column?.setFilterValue(option.value)
          onValueChange?.([option.value])
        }
        return
      }

      if (filterValues.length === 0) {
        if (!isControlled) column?.setFilterValue(undefined)
        onValueChange?.(undefined)
      } else {
        if (!isControlled) column?.setFilterValue(filterValues)
        onValueChange?.(filterValues)
      }
    },
    [column, isControlled, multiple, selectedValues, onValueChange]
  )

  const onReset = useCallback(
    (event?: React.MouseEvent) => {
      event?.stopPropagation()
      if (!isControlled) column?.setFilterValue(undefined)
      onValueChange?.(undefined)
    },
    [column, isControlled, onValueChange]
  )

  return {
    selectedValues,
    onItemSelect,
    onReset,
  }
}

/**
 * Faceted (option checklist) column filter. Direct-prop primitive: pass a
 * `column` and the option list. Works as a standalone popover trigger or
 * inside a column header dropdown.
 */
export function DataGridFacetedFilter<TData extends object, TValue>({
  column,
  title,
  options,
  multiple,
  value,
  onValueChange,
}: DataGridFacetedFilterProps<TData, TValue>) {
  const [open, setOpen] = useState(false)
  const resolvedTitle = useDerivedColumnTitle(column, column?.id ?? "Filter", title)

  const { selectedValues, onItemSelect, onReset } = useDataGridFacetedFilter({
    column,
    value,
    onValueChange,
    multiple,
  })

  const handleItemSelect = useCallback(
    (option: Option, isSelected: boolean) => {
      onItemSelect(option, isSelected)
      if (!multiple) {
        setOpen(false)
      }
    },
    [onItemSelect, multiple, setOpen]
  )

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button variant="outline" size="sm" className="h-8 border-dashed">
            {selectedValues.size > 0 ? (
              <div
                role="button"
                aria-label={`Clear ${resolvedTitle} filter`}
                tabIndex={0}
                onClick={onReset}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault()
                    onReset()
                  }
                }}
                className="rounded-sm opacity-70 transition-opacity hover:opacity-100 focus-visible:ring-1 focus-visible:ring-ring focus-visible:outline-none"
              >
                <XCircle className="size-4" />
              </div>
            ) : (
              <PlusCircle className="size-4" />
            )}
            {resolvedTitle}
            {selectedValues.size > 0 && (
              <>
                <Separator orientation="vertical" className="mx-2 h-4" />
                <Badge variant="secondary" className="rounded-sm px-1 font-normal lg:hidden">
                  {selectedValues.size}
                </Badge>
                <div className="hidden items-center gap-1 lg:flex">
                  {selectedValues.size > 2 ? (
                    <Badge variant="secondary" className="rounded-sm px-1 font-normal">
                      {selectedValues.size} selected
                    </Badge>
                  ) : (
                    options
                      .filter((option) => selectedValues.has(option.value))
                      .map((option) => (
                        <Badge
                          variant="secondary"
                          key={option.value}
                          className="rounded-sm px-1 font-normal"
                        >
                          {option.label}
                        </Badge>
                      ))
                  )}
                </div>
              </>
            )}
          </Button>
        }
      />
      <PopoverContent className="w-52 p-0" align="start">
        <DataGridFacetedFilterContent
          title={resolvedTitle}
          options={options}
          selectedValues={selectedValues}
          onItemSelect={handleItemSelect}
          onReset={onReset}
        />
      </PopoverContent>
    </Popover>
  )
}

export function DataGridFacetedFilterContent({
  title,
  options,
  selectedValues,
  onItemSelect,
  onReset,
}: {
  title?: string
  options: Option[]
  selectedValues: Set<string>
  onItemSelect: (option: Option, isSelected: boolean) => void
  onReset: (event?: React.MouseEvent) => void
}) {
  return (
    <Command>
      <CommandInput placeholder={title} className="pl-2" />
      <CommandList className="max-h-full">
        <CommandEmpty>No results found.</CommandEmpty>
        <CommandGroup className="max-h-75 overflow-x-hidden overflow-y-auto">
          {options.map((option) => {
            const isSelected = selectedValues.has(option.value)

            return (
              <CommandItem key={option.value} onSelect={() => onItemSelect(option, isSelected)}>
                <div
                  className={cn(
                    "mr-2 flex size-4 items-center justify-center rounded-sm border border-primary",
                    isSelected
                      ? "bg-primary text-primary-foreground"
                      : "opacity-50 [&_svg]:invisible"
                  )}
                >
                  <Check className="size-4" />
                </div>
                {option.icon && <option.icon className="mr-2 size-4" />}
                <span className="truncate">{option.label}</span>
                {option.count !== undefined && (
                  <span className="ml-auto font-mono text-xs">{option.count}</span>
                )}
              </CommandItem>
            )
          })}
        </CommandGroup>
        {selectedValues.size > 0 && (
          <>
            <CommandSeparator />
            <CommandGroup>
              <CommandItem onSelect={() => onReset()} className="justify-center text-center">
                Clear filters
              </CommandItem>
            </CommandGroup>
          </>
        )}
      </CommandList>
    </Command>
  )
}

DataGridFacetedFilter.displayName = "DataGridFacetedFilter"
