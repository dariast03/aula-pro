import type { FilterFn, Row } from "@tanstack/react-table"

import type { ExtendedColumnFilter, FilterOperator } from "../types"
import { FILTER_OPERATORS, FILTER_VARIANTS, JOIN_OPERATORS } from "./constants"

// ============================================================================
// Regex Cache for Performance
// ============================================================================

// LRU-style regex cache. At 1k rows × 10 cols, naive `new RegExp` per cell
// burns 100-500ms per keystroke; reuse drops it to 5-20ms.
const regexCache = new Map<string, RegExp>()
const MAX_REGEX_CACHE_SIZE = 100

// Module-scoped guard so the RELATIVE-not-implemented warning fires once.
let hasLoggedRelativeFilterWarning = false

// LRU-evicted regex cache lookup.
function getOrCreateRegex(pattern: string, flags: string): RegExp {
  const key = `${pattern}:${flags}`

  if (regexCache.has(key)) {
    const cachedRegex = regexCache.get(key)
    if (cachedRegex !== undefined) {
      return cachedRegex
    }
  }

  if (regexCache.size >= MAX_REGEX_CACHE_SIZE) {
    const firstKey = regexCache.keys().next().value
    if (firstKey !== undefined) {
      regexCache.delete(firstKey)
    }
  }

  try {
    const regex = new RegExp(pattern, flags)
    regexCache.set(key, regex)
    return regex
  } catch {
    const fallbackRegex = /(?!)/
    regexCache.set(key, fallbackRegex)
    return fallbackRegex
  }
}

// v9 FilterFn expects Row<TFeatures, TData>; `any` keeps the registry generic
// across every table feature bundle the grid accepts.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type DataGridFilterRow = Row<any, any>

/**
 * Custom filter function that handles extended filter operator objects, bare
 * arrays (ranges from sliders, multi-select values) and plain string contains.
 */
export const extendedFilter: FilterFn<any, any> = (row, columnId, filterValue, _addMeta) => {
  // If no filter value, show all rows
  if (!filterValue) return true

  // Handle the extended filter object format
  if (
    typeof filterValue === "object" &&
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    filterValue.operator &&
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    filterValue.value !== undefined
  ) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const filter = filterValue as ExtendedColumnFilter<any>
    return applyFilterOperator(row.getValue(columnId), filter.operator, filter.value)
  }

  // Handle raw array filter values
  if (Array.isArray(filterValue)) {
    const cellValue = row.getValue(columnId)
    if (cellValue == null) return false

    // Numeric ranges [min, max] from slider filters.
    if (
      filterValue.length === 2 &&
      typeof filterValue[0] === "number" &&
      typeof filterValue[1] === "number"
    ) {
      const [min, max] = filterValue
      const value = Number(cellValue)
      if (Number.isNaN(value)) return false
      return value >= min && value <= max
    }

    // String arrays (faceted multi-select). Case-insensitive for strings.
    if (typeof cellValue === "string") {
      const cellLower = cellValue.toLowerCase()
      return filterValue.some((val) =>
        typeof val === "string" ? val.toLowerCase() === cellLower : String(val) === cellValue
      )
    }
    return filterValue.some((val) => String(val) === String(cellValue))
  }

  // Fallback to default string contains for simple values
  const cellValue = row.getValue(columnId)
  if (cellValue == null) return false

  try {
    const cellStr = String(cellValue).toLowerCase()
    const filterStr = String(filterValue).toLowerCase()
    const escapedFilter = filterStr.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
    const regex = getOrCreateRegex(escapedFilter, "i")
    return regex.test(cellStr)
  } catch {
    return String(cellValue).toLowerCase().includes(String(filterValue).toLowerCase())
  }
}

/**
 * Applies a filter operator to a single cell value.
 */
function applyFilterOperator(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  cellValue: any,
  operator: FilterOperator,
  filterValue: unknown
): boolean {
  // Handle null/undefined cell values
  if (cellValue == null) {
    switch (operator) {
      case FILTER_OPERATORS.EMPTY:
        return true
      case FILTER_OPERATORS.NOT_EMPTY:
        return false
      default:
        return false
    }
  }

  const cellStr = String(cellValue).toLowerCase()
  const filterStr = String(filterValue).toLowerCase()

  switch (operator) {
    case FILTER_OPERATORS.ILIKE:
      try {
        const escapedFilter = filterStr.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
        return getOrCreateRegex(escapedFilter, "i").test(cellStr)
      } catch {
        return cellStr.includes(filterStr)
      }

    case FILTER_OPERATORS.NOT_ILIKE:
      try {
        const escapedFilter = filterStr.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
        return !getOrCreateRegex(escapedFilter, "i").test(cellStr)
      } catch {
        return !cellStr.includes(filterStr)
      }

    case FILTER_OPERATORS.EQ:
      if (typeof cellValue === "string" && typeof filterValue === "string") {
        return cellStr === filterStr
      }
      if (typeof cellValue === "boolean") {
        return String(cellValue) === String(filterValue)
      }
      if (typeof filterValue === "boolean") {
        return String(filterValue) === String(cellValue)
      }
      if (typeof cellValue === "object" && cellValue !== null && "getTime" in cellValue) {
        const dateCell = (cellValue as { getTime: () => number }).getTime()
        const dateFilter = Number(filterValue)
        if (!Number.isNaN(dateCell) && !Number.isNaN(dateFilter)) {
          const cellDate = new Date(dateCell).setHours(0, 0, 0, 0)
          const filterDate = new Date(dateFilter).setHours(0, 0, 0, 0)
          return cellDate === filterDate
        }
      }
      if (typeof cellValue === "number" || typeof filterValue === "number") {
        const numCell = Number(cellValue)
        const numFilter = Number(filterValue)
        if (!Number.isNaN(numCell) && !Number.isNaN(numFilter)) {
          return numCell === numFilter
        }
      }
      return cellValue === filterValue

    case FILTER_OPERATORS.NEQ:
      if (typeof cellValue === "string" && typeof filterValue === "string") {
        return cellStr !== filterStr
      }
      if (typeof cellValue === "object" && cellValue !== null && "getTime" in cellValue) {
        const dateCell = (cellValue as { getTime: () => number }).getTime()
        const dateFilter = Number(filterValue)
        if (!Number.isNaN(dateCell) && !Number.isNaN(dateFilter)) {
          const cellDate = new Date(dateCell).setHours(0, 0, 0, 0)
          const filterDate = new Date(dateFilter).setHours(0, 0, 0, 0)
          return cellDate !== filterDate
        }
      }
      if (typeof cellValue === "number" || typeof filterValue === "number") {
        const numCell = Number(cellValue)
        const numFilter = Number(filterValue)
        if (!Number.isNaN(numCell) && !Number.isNaN(numFilter)) {
          return numCell !== numFilter
        }
      }
      return cellValue !== filterValue

    case FILTER_OPERATORS.EMPTY:
      if (typeof cellValue === "string") {
        return cellValue.trim() === ""
      }
      return cellValue == null

    case FILTER_OPERATORS.NOT_EMPTY:
      if (typeof cellValue === "string") {
        return cellValue.trim() !== ""
      }
      return cellValue != null

    case FILTER_OPERATORS.LT: {
      const numCell = Number(cellValue)
      const numFilter = Number(filterValue)
      if (Number.isNaN(numCell) || Number.isNaN(numFilter)) return false
      return numCell < numFilter
    }

    case FILTER_OPERATORS.LTE: {
      const numCell = Number(cellValue)
      const numFilter = Number(filterValue)
      if (Number.isNaN(numCell) || Number.isNaN(numFilter)) return false
      return numCell <= numFilter
    }

    case FILTER_OPERATORS.GT: {
      const numCell = Number(cellValue)
      const numFilter = Number(filterValue)
      if (Number.isNaN(numCell) || Number.isNaN(numFilter)) return false
      return numCell > numFilter
    }

    case FILTER_OPERATORS.GTE: {
      const numCell = Number(cellValue)
      const numFilter = Number(filterValue)
      if (Number.isNaN(numCell) || Number.isNaN(numFilter)) return false
      return numCell >= numFilter
    }

    case FILTER_OPERATORS.BETWEEN:
      if (Array.isArray(filterValue) && filterValue.length === 2) {
        const [min, max] = filterValue
        const numValue = Number(cellValue)
        const numMin = Number(min)
        const numMax = Number(max)
        if (Number.isNaN(numValue) || Number.isNaN(numMin) || Number.isNaN(numMax)) return false
        return numValue >= numMin && numValue <= numMax
      }
      return false

    case FILTER_OPERATORS.IN:
      if (Array.isArray(filterValue)) {
        if (typeof cellValue === "string") {
          const cellLower = cellValue.toLowerCase()
          return filterValue.some((val) =>
            typeof val === "string" ? val.toLowerCase() === cellLower : val === cellValue
          )
        }
        return filterValue.some((val) => String(val) === String(cellValue))
      }
      return false

    case FILTER_OPERATORS.NOT_IN:
      if (Array.isArray(filterValue)) {
        if (typeof cellValue === "string") {
          const cellLower = cellValue.toLowerCase()
          return !filterValue.some((val) =>
            typeof val === "string" ? val.toLowerCase() === cellLower : val === cellValue
          )
        }
        return !filterValue.some((val) => String(val) === String(cellValue))
      }
      return true

    case FILTER_OPERATORS.RELATIVE:
      if (process.env.NODE_ENV !== "production") {
        throw new Error(
          "FILTER_OPERATORS.RELATIVE is not yet implemented. Either remove the 'Is relative to today' option from the date filter UI or implement this case."
        )
      }
      if (!hasLoggedRelativeFilterWarning) {
        hasLoggedRelativeFilterWarning = true
        console.error(
          "FILTER_OPERATORS.RELATIVE is not yet implemented — returning no matches in production to avoid silently passing all rows."
        )
      }
      return false

    default:
      try {
        const escapedFilter = filterStr.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
        return getOrCreateRegex(escapedFilter, "i").test(cellStr)
      } catch {
        return cellStr.includes(filterStr)
      }
  }
}

/**
 * Filter function for number range (slider) filters.
 * Handles `[min, max]` arrays and extended operator objects.
 */
export const numberRangeFilter: FilterFn<any, any> = (row, columnId, filterValue, addMeta) => {
  if (!filterValue) return true

  if (
    typeof filterValue === "object" &&
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    filterValue.operator &&
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    filterValue.value !== undefined
  ) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const filter = filterValue as ExtendedColumnFilter<any>
    return applyFilterOperator(row.getValue(columnId), filter.operator, filter.value)
  }

  if (Array.isArray(filterValue) && filterValue.length === 2) {
    const [min, max] = filterValue
    const value = Number(row.getValue(columnId))
    if (Number.isNaN(value)) return false
    const numMin = Number(min)
    const numMax = Number(max)
    if (Number.isNaN(numMin) || Number.isNaN(numMax)) return false
    return value >= numMin && value <= numMax
  }

  return extendedFilter(row, columnId, filterValue, addMeta)
}

/**
 * Filter function for date / date range filters.
 * Handles single timestamps, `[from, to]` timestamps and extended operators.
 */
export const dateRangeFilter: FilterFn<any, any> = (row, columnId, filterValue, addMeta) => {
  if (!filterValue) return true

  if (
    typeof filterValue === "object" &&
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    filterValue.operator &&
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    filterValue.value !== undefined
  ) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const filter = filterValue as ExtendedColumnFilter<any>
    return applyFilterOperator(row.getValue(columnId), filter.operator, filter.value)
  }

  const rowValue = row.getValue(columnId)
  if (!rowValue) return false

  const rowTimestamp =
    rowValue instanceof Date
      ? rowValue.getTime()
      : typeof rowValue === "number"
        ? rowValue
        : new Date(rowValue as string).getTime()

  if (Number.isNaN(rowTimestamp)) return false

  if (Array.isArray(filterValue)) {
    if (filterValue.length === 2) {
      const fromTime = Number(filterValue[0])
      const toTime = Number(filterValue[1])
      if (Number.isNaN(fromTime) || Number.isNaN(toTime)) return false
      return rowTimestamp >= fromTime && rowTimestamp <= toTime
    }
    if (filterValue.length === 1) {
      const dateTime = Number(filterValue[0])
      if (Number.isNaN(dateTime)) return false
      const rowDate = new Date(rowTimestamp).setHours(0, 0, 0, 0)
      const filterDate = new Date(dateTime).setHours(0, 0, 0, 0)
      return rowDate === filterDate
    }
  }

  if (typeof filterValue === "number") {
    const rowDate = new Date(rowTimestamp).setHours(0, 0, 0, 0)
    const filterDate = new Date(filterValue).setHours(0, 0, 0, 0)
    return rowDate === filterDate
  }

  return extendedFilter(row, columnId, filterValue, addMeta)
}

/**
 * Helper to create a filter value with an operator attached.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const createFilterValue = <TData extends object = any>(
  operator: FilterOperator,
  value: unknown
): ExtendedColumnFilter<TData> => {
  return {
    id: "" as Extract<keyof TData, string>,
    filterId: "",
    operator,
    value: value as string | string[],
    variant: FILTER_VARIANTS.TEXT,
    joinOperator: JOIN_OPERATORS.AND,
  }
}

export { getOrCreateRegex }

export type { DataGridFilterRow }
