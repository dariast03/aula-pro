import { useParams } from "@tanstack/react-router"
import { ChartColumnIcon, SaveIcon } from "lucide-react"
import { useMemo, useState } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { useCourseModules } from "@/modules/courses/hooks/use-course-modules"

import { GradeSheet } from "../components/grade-sheet/grade-sheet"
import { useGradeSheet } from "../hooks/use-grade-sheet"
import { useSaveGradeSheet } from "../hooks/use-save-grade-sheet"
import { buildTree } from "../lib/tree"
import { gradeKey } from "../lib/types"

/**
 * Página de planilla por curso (legacy): muestra la planilla del primer módulo
 * del curso. La experiencia completa por módulo vive en /grades.
 */
export function CourseGradesPage() {
  const { courseId: courseIdParam } = useParams({ from: "/_admin/courses/$courseId" })
  const courseId = Number(courseIdParam)

  const modulesQuery = useCourseModules(courseId)
  const firstModuleId = modulesQuery.data?.[0]?.id ?? 0

  const sheetQuery = useGradeSheet(firstModuleId)
  const saveMutation = useSaveGradeSheet()

  const data = sheetQuery.data
  const roots = useMemo(() => (data ? buildTree(data.categories, data.items) : []), [data])

  const stateKey = String(firstModuleId)
  const [editState, setEditState] = useState<{
    key: string
    edits: Record<string, number | null>
  }>({ key: "", edits: {} })
  const edits = editState.key === stateKey ? editState.edits : {}

  const dirty = Object.keys(edits).length > 0

  function handleEditCell(enrollmentId: number, gradeItemId: number, value: number | null) {
    setEditState((prev) => {
      const base = prev.key === stateKey ? prev.edits : {}
      return { key: stateKey, edits: { ...base, [gradeKey(enrollmentId, gradeItemId)]: value } }
    })
  }

  async function handleSave() {
    if (!dirty || firstModuleId === 0) return
    const upserts: Array<{ enrollmentId: number; gradeItemId: number; score: number }> = []
    const deletes: Array<{ enrollmentId: number; gradeItemId: number }> = []
    for (const [key, value] of Object.entries(edits)) {
      const sep = key.indexOf("|")
      const enrollmentId = Number(key.slice(0, sep))
      const gradeItemId = Number(key.slice(sep + 1))
      if (!Number.isInteger(enrollmentId) || !Number.isInteger(gradeItemId)) continue
      if (value === null) deletes.push({ enrollmentId, gradeItemId })
      else upserts.push({ enrollmentId, gradeItemId, score: value })
    }

    try {
      await saveMutation.mutateAsync({ moduleId: firstModuleId, upserts, deletes })
      setEditState({ key: stateKey, edits: {} })
      toast.success(`Calificaciones guardadas (${upserts.length + deletes.length} cambios)`)
    } catch {
      toast.error("No se pudo guardar las calificaciones")
    }
  }

  const hasStructure = roots.length > 0
  const rosterCount = data?.roster.length ?? 0

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-semibold">
            <ChartColumnIcon className="size-5 text-primary" />
            Planilla de calificaciones
          </h2>
          <p className="text-sm text-muted-foreground">
            Notas del primer módulo del curso. Usa Calificaciones en el menú para elegir el módulo.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {dirty ? (
            <span className="text-xs text-muted-foreground">Cambios sin guardar</span>
          ) : null}
          <Button onClick={() => void handleSave()} disabled={!dirty || saveMutation.isPending}>
            <SaveIcon className="mr-1 size-4" />
            Guardar
          </Button>
        </div>
      </div>

      {modulesQuery.isPending || sheetQuery.isPending ? (
        <div className="h-64 animate-pulse rounded-md border bg-muted/30" />
      ) : !hasStructure ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <ChartColumnIcon />
            </EmptyMedia>
            <EmptyTitle>Sin estructura de calificaciones</EmptyTitle>
            <EmptyDescription>
              Este módulo todavía no tiene categorías ni indicadores configurados.
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent />
        </Empty>
      ) : rosterCount === 0 ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <ChartColumnIcon />
            </EmptyMedia>
            <EmptyTitle>Sin estudiantes matriculados</EmptyTitle>
            <EmptyDescription>
              Matricula estudiantes en este curso para ver la planilla de notas.
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent />
        </Empty>
      ) : (
        <GradeSheet
          roots={roots}
          roster={data?.roster ?? []}
          records={data?.records ?? {}}
          edits={edits}
          onEditCell={handleEditCell}
        />
      )}
    </div>
  )
}
