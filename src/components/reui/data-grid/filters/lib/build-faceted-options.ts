import type { Row, Table } from "@tanstack/react-table"

import type { Option } from "../types"
import { getFilteredRowsExcludingColumn } from "./filter-rows"
import { formatLabel } from "./format"

export interface BuildFacetedOptionsConfig {
  /**
   * If provided, these options are the source of truth and the returned list
   * is a subset of them (optionally narrowed by `limitToFilteredRows` and
   * enriched with live counts).
   */
  staticOptions?: Option[]
  /**
   * Narrow the returned options to values that exist in rows passing every
   * *other* active filter (the current column's own filter is excluded).
   */
  limitToFilteredRows: boolean
  /**
   * Compute counts against filtered rows (again, excluding the current
   * column's filter) rather than against the full core row model.
   */
  dynamicCounts: boolean
  /**
   * When false, `count` is stripped from the output for a consistent shape.
   */
  showCounts: boolean
  /**
   * When deriving options from rows, run labels through `formatLabel` (title
   * case etc.). Ignored when `staticOptions` is provided.
   */
  autoOptionsFormat: boolean
  /**
   * Optional per-column label formatter. Wins over `autoOptionsFormat` when
   * present.
   */
  formatOptionLabel?: (value: string) => string
}

/**
 * Pure builder for the option list surfaced by a faceted filter. Handles
 * both explicit `staticOptions` (narrow + enrich with counts) and
 * row-derived options.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function buildFacetedOptions(
  table: Table<any, any>,
  coreRows: Array<Row<any, any>>,
  accessorKey: string,
  columnFilters: Array<{ id: string; value: unknown }>,
  globalFilter: unknown,
  config: BuildFacetedOptionsConfig
): Option[] {
  const {
    staticOptions,
    limitToFilteredRows,
    dynamicCounts,
    showCounts,
    autoOptionsFormat,
    formatOptionLabel,
  } = config

  // Fast path: explicit options, no narrowing, no counts.
  if (staticOptions && !limitToFilteredRows && !showCounts) {
    return staticOptions.map((opt) => ({ ...opt, count: undefined }))
  }

  const needsFilteredRows = limitToFilteredRows || dynamicCounts
  const filteredRows = needsFilteredRows
    ? getFilteredRowsExcludingColumn(table, coreRows, accessorKey, columnFilters, globalFilter)
    : coreRows

  const optionRows = limitToFilteredRows ? filteredRows : coreRows
  const countRows = dynamicCounts ? filteredRows : coreRows

  const availableValues = collectRowValues(optionRows, accessorKey)

  // The column's own currently-selected values must never be narrowed away.
  const selectedValues = getSelectedValues(columnFilters, accessorKey)
  const keepValue = (value: string) => availableValues.has(value) || selectedValues.has(value)

  let baseOptions: Option[]
  if (staticOptions) {
    baseOptions = limitToFilteredRows
      ? staticOptions.filter((opt) => keepValue(opt.value))
      : staticOptions
  } else {
    const optionValues = limitToFilteredRows
      ? new Set([...availableValues, ...selectedValues])
      : availableValues
    baseOptions = Array.from(optionValues)
      .map((value) => ({
        value,
        label: formatOptionLabel
          ? formatOptionLabel(value)
          : autoOptionsFormat
            ? formatLabel(value)
            : value,
      }))
      .sort((a, b) => a.label.localeCompare(b.label))
  }

  if (!showCounts) {
    return baseOptions.map((opt) => ({ ...opt, count: undefined }))
  }

  const targetValues = new Set(baseOptions.map((opt) => opt.value))
  const valueCounts = new Map<string, number>()
  for (const row of countRows) {
    const raw = row.getValue(accessorKey) as unknown
    const values: unknown[] = Array.isArray(raw) ? raw : [raw]
    for (const v of values) {
      if (v == null) continue
      const str = String(v)
      if (!str) continue
      if (targetValues.has(str)) {
        valueCounts.set(str, (valueCounts.get(str) ?? 0) + 1)
      }
    }
  }

  return baseOptions.map((opt) => ({
    ...opt,
    // Prefer a caller-supplied count over the row-derived one.
    count: opt.count ?? valueCounts.get(opt.value) ?? 0,
  }))
}

/**
 * Extract the set of selected values from a single column's filter value,
 * tolerating every shape it can take: the `ExtendedColumnFilter` object
 * (`{ value: string | string[] }`) and the legacy bare array / scalar.
 */
export function extractFilterSelectedValues(rawValue: unknown): Set<string> {
  let raw = rawValue
  if (raw && typeof raw === "object" && !Array.isArray(raw) && "value" in raw) {
    raw = (raw as { value: unknown }).value
  }
  if (raw == null || raw === "") return new Set()

  const values = Array.isArray(raw) ? raw : [raw]
  return new Set(values.filter((v) => v != null && v !== "").map(String))
}

function getSelectedValues(
  columnFilters: Array<{ id: string; value: unknown }>,
  accessorKey: string
): Set<string> {
  const entry = columnFilters.find((filter) => filter.id === accessorKey)
  return entry ? extractFilterSelectedValues(entry.value) : new Set()
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function collectRowValues(rows: Array<Row<any, any>>, accessorKey: string): Set<string> {
  const set = new Set<string>()
  for (const row of rows) {
    const raw = row.getValue(accessorKey) as unknown
    const values: unknown[] = Array.isArray(raw) ? raw : [raw]
    for (const v of values) {
      if (v == null) continue
      const str = String(v)
      if (str) set.add(str)
    }
  }
  return set
}
