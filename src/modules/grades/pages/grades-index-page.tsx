import { ChartColumnIcon, FolderIcon, GraduationCapIcon, LayersIcon, SaveIcon } from "lucide-react"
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { useSessionStore } from "@/lib/stores/session"
import { useCourseModules } from "@/modules/courses/hooks/use-course-modules"
import { useCourses } from "@/modules/courses/hooks/use-courses"
import { Route } from "@/routes/_admin/grades"

import { GradeSheet } from "../components/grade-sheet/grade-sheet"
import { useGradeSheet } from "../hooks/use-grade-sheet"
import { useSaveGradeSheet } from "../hooks/use-save-grade-sheet"
import { buildTree } from "../lib/tree"
import { gradeKey } from "../lib/types"

function CourseSelect({
  courses,
  value,
  onValueChange,
  className,
}: {
  courses: Array<{ id: number; name: string }>
  value: number | null
  onValueChange: (courseId: number | null) => void
  className?: string
}) {
  return (
    <Select
      value={value === null ? null : String(value)}
      onValueChange={(selected) => onValueChange(selected ? Number(selected) : null)}
      disabled={courses.length === 0}
    >
      <SelectTrigger className={className}>
        <SelectValue placeholder="Seleccionar un curso">
          {(selected: string | null) =>
            courses.find((course) => String(course.id) === selected)?.name ?? "Seleccionar un curso"
          }
        </SelectValue>
      </SelectTrigger>
      <SelectContent className="w-full">
        <SelectItem value={null}>Seleccionar Curso</SelectItem>
        {courses.map((course) => (
          <SelectItem key={course.id} value={String(course.id)}>
            {course.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

function ModuleSelect({
  modules,
  value,
  onValueChange,
  className,
}: {
  modules: Array<{ id: number; name: string }>
  value: number | null
  onValueChange: (moduleId: number | null) => void
  className?: string
}) {
  return (
    <Select
      value={value === null ? null : String(value)}
      onValueChange={(selected) => onValueChange(selected ? Number(selected) : null)}
      disabled={modules.length === 0}
    >
      <SelectTrigger className={className}>
        <SelectValue placeholder="Seleccionar un módulo">
          {(selected: string | null) =>
            modules.find((module) => String(module.id) === selected)?.name ??
            "Seleccionar un módulo"
          }
        </SelectValue>
      </SelectTrigger>
      <SelectContent className="w-full">
        <SelectItem value={null}>Seleccionar Módulo</SelectItem>
        {modules.map((module) => (
          <SelectItem key={module.id} value={String(module.id)}>
            {module.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

export function GradesPage() {
  const navigate = Route.useNavigate()
  const activePeriodId = useSessionStore((state) => state.activePeriodId)
  const periodId = typeof activePeriodId === "number" ? activePeriodId : -1

  const coursesQuery = useCourses({ status: "active", periodId })
  const courses = useMemo(() => coursesQuery.data ?? [], [coursesQuery.data])

  const search = Route.useSearch()
  const courseId = search.courseId ?? null
  const moduleId = search.moduleId ?? null
  const setSearch = (next: { courseId?: number | null; moduleId?: number | null }) =>
    void navigate({
      search: {
        courseId: next.courseId ?? undefined,
        moduleId: next.moduleId ?? undefined,
      },
      replace: true,
    })

  const modulesQuery = useCourseModules(courseId ?? 0)
  const modules = useMemo(() => modulesQuery.data ?? [], [modulesQuery.data])

  // Si el módulo seleccionado ya no pertenece al curso, lo limpiamos.
  const validModuleId =
    moduleId !== null && modules.some((m) => m.id === moduleId) ? moduleId : null

  const sheetQuery = useGradeSheet(validModuleId ?? 0)
  const saveMutation = useSaveGradeSheet()

  const data = sheetQuery.data
  const roots = useMemo(() => (data ? buildTree(data.categories, data.items) : []), [data])

  const stateKey = String(validModuleId ?? 0)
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
    if (!dirty || validModuleId === null) return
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
      await saveMutation.mutateAsync({ moduleId: validModuleId, upserts, deletes })
      setEditState({ key: stateKey, edits: {} })
      toast.success(`Calificaciones guardadas (${upserts.length + deletes.length} cambios)`)
    } catch {
      toast.error("No se pudo guardar las calificaciones")
    }
  }

  const ready = !coursesQuery.isPending
  const hasStructure = roots.length > 0
  const rosterCount = data?.roster.length ?? 0
  const selectedCourse = courses.find((c) => c.id === courseId)

  return (
    <div className="flex flex-1 flex-col gap-6 p-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold">
          <GraduationCapIcon className="size-7 text-primary" />
          Calificaciones
        </h1>
        <p className="text-muted-foreground">
          Selecciona un curso y su módulo para cargar las notas.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <CourseSelect
          courses={courses}
          value={courseId}
          onValueChange={(id) => setSearch({ courseId: id, moduleId: null })}
          className="w-64"
        />
        {courseId !== null ? (
          <ModuleSelect
            modules={modules}
            value={validModuleId}
            onValueChange={(id) => setSearch({ courseId, moduleId: id })}
            className="w-64"
          />
        ) : null}
        {dirty ? <span className="text-xs text-muted-foreground">Cambios sin guardar</span> : null}
        <Button
          onClick={() => void handleSave()}
          disabled={!dirty || saveMutation.isPending}
          className="ml-auto"
        >
          <SaveIcon className="mr-1 size-4" />
          Guardar
        </Button>
      </div>

      {!ready ? (
        <div className="h-64 animate-pulse rounded-md border bg-muted/30" />
      ) : courses.length === 0 ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <FolderIcon />
            </EmptyMedia>
            <EmptyTitle>Sin cursos en este período</EmptyTitle>
            <EmptyDescription>
              Crea un curso y matricula estudiantes para registrar calificaciones.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : courseId === null ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <FolderIcon />
            </EmptyMedia>
            <EmptyTitle>Selecciona un curso</EmptyTitle>
            <EmptyDescription>Elige de qué curso quieres ver las calificaciones.</EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <CourseSelect
              courses={courses}
              value={courseId}
              onValueChange={(id) => setSearch({ courseId: id, moduleId: null })}
              className="w-64"
            />
          </EmptyContent>
        </Empty>
      ) : modulesQuery.isPending ? (
        <div className="h-64 animate-pulse rounded-md border bg-muted/30" />
      ) : modules.length === 0 ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <LayersIcon />
            </EmptyMedia>
            <EmptyTitle>Sin módulos en este curso</EmptyTitle>
            <EmptyDescription>
              Agrega módulos al curso desde la pestaña Módulos para configurar sus calificaciones.
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button
              variant="outline"
              onClick={() =>
                void navigate({
                  to: "/courses/$courseId/modules",
                  params: { courseId: String(courseId) },
                })
              }
            >
              Ir a Módulos
            </Button>
          </EmptyContent>
        </Empty>
      ) : validModuleId === null ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <LayersIcon />
            </EmptyMedia>
            <EmptyTitle>Selecciona un módulo</EmptyTitle>
            <EmptyDescription>Cada módulo tiene su propia planilla de notas.</EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <ModuleSelect
              modules={modules}
              value={validModuleId}
              onValueChange={(id) => setSearch({ courseId, moduleId: id })}
              className="w-64"
            />
          </EmptyContent>
        </Empty>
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
          <EmptyContent>
            <Button
              variant="outline"
              onClick={() =>
                void navigate({
                  to: "/courses/$courseId/modules/$moduleId",
                  params: { courseId: String(courseId), moduleId: String(validModuleId) },
                })
              }
            >
              Editar estructura
            </Button>
          </EmptyContent>
        </Empty>
      ) : rosterCount === 0 ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <ChartColumnIcon />
            </EmptyMedia>
            <EmptyTitle>Sin estudiantes matriculados</EmptyTitle>
            <EmptyDescription>
              Matricula estudiantes en el curso para ver la planilla de notas.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-muted-foreground">
              {selectedCourse?.name ?? "Curso"} ·{" "}
              {modules.find((m) => m.id === validModuleId)?.name ?? "Módulo"}
            </p>
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                void navigate({
                  to: "/courses/$courseId/modules/$moduleId",
                  params: { courseId: String(courseId), moduleId: String(validModuleId) },
                })
              }
            >
              <LayersIcon className="size-3.5" />
              Editar estructura
            </Button>
          </div>
          <GradeSheet
            roots={roots}
            roster={data?.roster ?? []}
            records={data?.records ?? {}}
            edits={edits}
            onEditCell={handleEditCell}
          />
        </div>
      )}
    </div>
  )
}
