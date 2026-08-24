import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react"

import type { CategoryRow } from "../lib/types"

type CategoryDialogState = "create" | "edit" | null

interface CategoryDialogContextValue {
  open: CategoryDialogState
  currentRow: CategoryRow | null
  openCreate: () => void
  openEdit: (row: CategoryRow) => void
  setOpen: (open: CategoryDialogState) => void
}

const CategoryDialogContext = createContext<CategoryDialogContextValue | null>(null)

const CLEAR_ROW_DELAY_MS = 300

export function CategoryDialogProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState<CategoryDialogState>(null)
  const [currentRow, setCurrentRow] = useState<CategoryRow | null>(null)
  const clearRowTimeoutRef = useRef<number | null>(null)

  const cancelPendingClear = useCallback(() => {
    if (clearRowTimeoutRef.current !== null) {
      window.clearTimeout(clearRowTimeoutRef.current)
      clearRowTimeoutRef.current = null
    }
  }, [])

  useEffect(() => cancelPendingClear, [cancelPendingClear])

  const handleSetOpen = useCallback(
    (next: CategoryDialogState) => {
      setOpen(next)
      if (next === null) {
        cancelPendingClear()
        clearRowTimeoutRef.current = window.setTimeout(() => {
          setCurrentRow(null)
          clearRowTimeoutRef.current = null
        }, CLEAR_ROW_DELAY_MS)
      }
    },
    [cancelPendingClear]
  )

  const openCreate = useCallback(() => {
    cancelPendingClear()
    setCurrentRow(null)
    setOpen("create")
  }, [cancelPendingClear])

  const openEdit = useCallback(
    (row: CategoryRow) => {
      cancelPendingClear()
      setCurrentRow(row)
      setOpen("edit")
    },
    [cancelPendingClear]
  )

  const value = useMemo(
    () => ({
      open,
      currentRow,
      openCreate,
      openEdit,
      setOpen: handleSetOpen,
    }),
    [open, currentRow, openCreate, openEdit, handleSetOpen]
  )

  return <CategoryDialogContext.Provider value={value}>{children}</CategoryDialogContext.Provider>
}

export function useCategoryDialog(): CategoryDialogContextValue {
  const context = useContext(CategoryDialogContext)
  if (!context) {
    throw new Error("useCategoryDialog debe usarse dentro de CategoryDialogProvider")
  }
  return context
}
