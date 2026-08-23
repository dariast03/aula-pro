export const JOIN_OPERATORS = {
  AND: "and",
  OR: "or",
  MIXED: "mixed",
} as const

export const FILTER_OPERATORS = {
  ILIKE: "ilike",
  NOT_ILIKE: "not.ilike",
  EQ: "eq",
  NEQ: "neq",
  IN: "in",
  NOT_IN: "not.in",
  EMPTY: "empty",
  NOT_EMPTY: "not.empty",
  LT: "lt",
  LTE: "lte",
  GT: "gt",
  GTE: "gte",
  BETWEEN: "between",
  RELATIVE: "relative",
} as const

export const FILTER_VARIANTS = {
  TEXT: "text",
  NUMBER: "number",
  RANGE: "range",
  DATE: "date",
  DATE_RANGE: "dateRange",
  SELECT: "select",
  MULTI_SELECT: "multiSelect",
  BOOLEAN: "boolean",
} as const

/** Max height for scrollable filter popovers. */
export const UI_CONSTANTS = {
  MAX_FILTER_DISPLAY_HEIGHT: 300,
} as const

/** Default debounce delay in milliseconds for search inputs. */
export const DEBOUNCE_DELAY_MS = 300
