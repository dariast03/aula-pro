import { useNavigate, useParams } from "@tanstack/react-router"
import { ArrowLeftIcon, LoaderCircleIcon } from "lucide-react"
import { useMemo, useState } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { formatDbError } from "@/lib/db/errors"
import { formatStudentName } from "@/modules/students/lib/name"

import { useAddStudentsToCourse } from "../hooks/use-add-students-to-course"
import { useAvailableStudents } from "../hooks/use-available-students"
import { useDefaultEnrollmentStatus } from "../hooks/use-default-enrollment-status"

export function CourseAddStudentsPage() {
  const { courseId } = useParams({ from: "/_admin/courses/$courseId" })
  const navigate = useNavigate()
  const availableQuery = useAvailableStudents(Number(courseId))
  const defaultStatusQuery = useDefaultEnrollmentStatus()
  const addMutation = useAddStudentsToCourse()
  const [selected, setSelected] = useState<Set<number>>(new Set())
  const [search, setSearch] = useState("")

  const students = availableQuery.data ?? []
  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase()
    if (term.length === 0) return students
    return students.filter(
      (student) =>
        formatStudentName(student).toLowerCase().includes(term) ||
        (student.documentNumber ?? "").toLowerCase().includes(term)
    )
  }, [students, search])

  function toggle(studentId: number) {
    setSelected((current) => {
      const next = new Set(current)
      if (next.has(studentId)) next.delete(studentId)
      else next.add(studentId)
      return next
    })
  }

  const allVisibleSelected =
    filtered.length > 0 && filtered.every((student) => selected.has(student.id))

  function toggleAllVisible() {
    setSelected((current) => {
      const next = new Set(current)
      if (allVisibleSelected) {
        for (const student of filtered) next.delete(student.id)
      } else {
        for (const student of filtered) next.add(student.id)
      }
      return next
    })
  }

  async function handleAdd() {
    const statusId = defaultStatusQuery.data
    if (statusId === null || undefined === statusId) {
      toast.error("No se encontró el estado de inscripción por defecto")
      return
    }
    try {
      await addMutation.mutateAsync({
        courseId: Number(courseId),
        studentIds: [...selected],
        enrollmentStatusId: statusId,
      })
      toast.success(`${selected.size} estudiante(s) matriculados`)
      void navigate({ to: "/courses/$courseId/students", params: { courseId } })
    } catch (error) {
      toast.error(formatDbError(error))
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-2">
        <Button
          variant="ghost"
          size="sm"
          className="gap-1 px-2"
          onClick={() => void navigate({ to: "/courses/$courseId/students", params: { courseId } })}
        >
          <ArrowLeftIcon className="size-3.5" />
          Volver
        </Button>
        <span className="text-sm text-muted-foreground">
          Se usarán los estados de inscripción configurados.
        </span>
      </div>

      {availableQuery.isPending ? (
        <div className="flex justify-center py-16">
          <LoaderCircleIcon className="size-6 animate-spin text-muted-foreground" />
        </div>
      ) : filtered.length === 0 ? (
        <p className="py-10 text-center text-sm text-muted-foreground">
          No hay estudiantes disponibles para matricular (todos ya pertenecen al curso o el catálogo
          está vacío).
        </p>
      ) : (
        <>
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Buscar estudiante…"
            className="max-w-xs"
          />
          <Button variant="outline" size="sm" onClick={toggleAllVisible}>
            {allVisibleSelected ? "Deseleccionar visibles" : "Seleccionar visibles"}
          </Button>
          <div className="flex flex-col divide-y rounded-xl border">
            {filtered.map((student) => (
              <label
                key={student.id}
                className="flex cursor-pointer items-center gap-3 px-4 py-2.5 text-sm hover:bg-muted/40"
              >
                <Checkbox
                  checked={selected.has(student.id)}
                  onCheckedChange={() => toggle(student.id)}
                />
                <span className="truncate font-medium">{formatStudentName(student)}</span>
                <span className="ml-auto truncate text-xs text-muted-foreground">
                  {student.documentNumber ?? ""}
                </span>
              </label>
            ))}
          </div>
        </>
      )}

      <div className="sticky bottom-0 flex items-center justify-end gap-2 border-t bg-background py-3">
        <span className="me-auto text-sm text-muted-foreground">{selected.size} seleccionados</span>
        <Button
          variant="outline"
          onClick={() => void navigate({ to: "/courses/$courseId/students", params: { courseId } })}
        >
          Cancelar
        </Button>
        <Button
          onClick={() => void handleAdd()}
          disabled={selected.size === 0 || addMutation.isPending || !defaultStatusQuery.data}
        >
          {addMutation.isPending ? <LoaderCircleIcon className="animate-spin" /> : null}
          Agregar estudiantes
        </Button>
      </div>
    </div>
  )
}
