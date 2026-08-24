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

import type { StudentRow } from "../lib/types"

type StudentDialogState = "create" | "edit" | null

interface StudentDialogContextValue {
  open: StudentDialogState
  currentRow: StudentRow | null
  openCreate: () => void
  openEdit: (row: StudentRow) => void
  setOpen: (open: StudentDialogState) => void
}

const StudentDialogContext = createContext<StudentDialogContextValue | null>(null)

const CLEAR_ROW_DELAY_MS = 300

export function StudentDialogProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState<StudentDialogState>(null)
  const [currentRow, setCurrentRow] = useState<StudentRow | null>(null)
  const clearRowTimeoutRef = useRef<number | null>(null)

  const cancelPendingClear = useCallback(() => {
    if (clearRowTimeoutRef.current !== null) {
      window.clearTimeout(clearRowTimeoutRef.current)
      clearRowTimeoutRef.current = null
    }
  }, [])

  useEffect(() => cancelPendingClear, [cancelPendingClear])

  const handleSetOpen = useCallback(
    (next: StudentDialogState) => {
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
    (row: StudentRow) => {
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

  return <StudentDialogContext.Provider value={value}>{children}</StudentDialogContext.Provider>
}

export function useStudentDialog(): StudentDialogContextValue {
  const context = useContext(StudentDialogContext)
  if (!context) {
    throw new Error("useStudentDialog debe usarse dentro de StudentDialogProvider")
  }
  return context
}
