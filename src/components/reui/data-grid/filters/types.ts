import { FILTER_OPERATORS, FILTER_VARIANTS, JOIN_OPERATORS } from "./lib/constants"

export type FilterVariant = (typeof FILTER_VARIANTS)[keyof typeof FILTER_VARIANTS]

export type FilterOperator = (typeof FILTER_OPERATORS)[keyof typeof FILTER_OPERATORS]

export type JoinOperator = (typeof JOIN_OPERATORS)[keyof typeof JOIN_OPERATORS]

export interface Option {
  label: string
  value: string
  count?: number
  icon?: React.ComponentType<{ className?: string }>
}

/**
 * Extended column filter with additional metadata. Kept for compatibility with
 * the advanced filter value shapes; standalone filters in this folder write
 * plain values (arrays / timestamps / strings) instead.
 */
export interface ExtendedColumnFilter<TData extends object> {
  id: Extract<keyof TData, string>
  value: string | string[]
  variant: FilterVariant
  operator: FilterOperator
  filterId: string
  joinOperator?: JoinOperator
}
