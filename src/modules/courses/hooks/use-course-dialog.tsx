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

import type { CourseRow } from "../lib/types"

type CourseDialogState = "create" | "edit" | null

interface CourseDialogContextValue {
  open: CourseDialogState
  currentRow: CourseRow | null
  openCreate: () => void
  openEdit: (row: CourseRow) => void
  setOpen: (open: CourseDialogState) => void
}

const CourseDialogContext = createContext<CourseDialogContextValue | null>(null)

const CLEAR_ROW_DELAY_MS = 300

export function CourseDialogProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState<CourseDialogState>(null)
  const [currentRow, setCurrentRow] = useState<CourseRow | null>(null)
  const clearRowTimeoutRef = useRef<number | null>(null)

  const cancelPendingClear = useCallback(() => {
    if (clearRowTimeoutRef.current !== null) {
      window.clearTimeout(clearRowTimeoutRef.current)
      clearRowTimeoutRef.current = null
    }
  }, [])

  useEffect(() => cancelPendingClear, [cancelPendingClear])

  const handleSetOpen = useCallback(
    (next: CourseDialogState) => {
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
    (row: CourseRow) => {
      cancelPendingClear()
      setCurrentRow(row)
      setOpen("edit")
    },
    [cancelPendingClear]
  )

  const value = useMemo(
    () => ({ open, currentRow, openCreate, openEdit, setOpen: handleSetOpen }),
    [open, currentRow, openCreate, openEdit, handleSetOpen]
  )

  return <CourseDialogContext.Provider value={value}>{children}</CourseDialogContext.Provider>
}

export function useCourseDialog(): CourseDialogContextValue {
  const context = useContext(CourseDialogContext)
  if (!context) {
    throw new Error("useCourseDialog debe usarse dentro de CourseDialogProvider")
  }
  return context
}
