import { useNavigate } from "@tanstack/react-router"
import {
  ArchiveRestoreIcon,
  EllipsisVerticalIcon,
  GraduationCapIcon,
  PencilIcon,
  PlusIcon,
  UsersIcon,
} from "lucide-react"
import { useState } from "react"

import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { useSessionStore } from "@/lib/stores/session"
import { AppShell } from "@/modules/shared"

import { CourseDialogs } from "../components/course-dialogs"
import { CourseDialogProvider, useCourseDialog } from "../hooks/use-course-dialog"
import { useCourses } from "../hooks/use-courses"
import type { CourseRow } from "../lib/types"

function CourseCard({ course }: { course: CourseRow }) {
  const navigate = useNavigate()
  const { openEdit } = useCourseDialog()

  return (
    <Card className="group relative py-0 transition-colors hover:border-primary/50">
      <button
        type="button"
        aria-label={`Abrir ${course.name}`}
        onClick={() =>
          void navigate({ to: "/courses/$courseId", params: { courseId: String(course.id) } })
        }
        className="h-full w-full rounded-xl p-4 text-left"
      >
        <span className="line-clamp-2 block pr-6 font-semibold">{course.name}</span>

        <span className="mt-0.5 block truncate text-xs font-medium text-primary/90">
          {course.periodName}
        </span>
        <span className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground">
          <UsersIcon className="size-3.5" />
          {course.enrolledCount} estudiantes
        </span>
      </button>
      <div className="absolute top-2 right-2">
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={`Acciones para ${course.name}`}
                onClick={(event) => event.stopPropagation()}
              />
            }
          >
            <EllipsisVerticalIcon />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-40">
            <DropdownMenuItem
              onClick={(event) => {
                event.stopPropagation()
                openEdit(course)
              }}
            >
              <PencilIcon />
              Editar
            </DropdownMenuItem>
            {course.deletedAt ? (
              <DropdownMenuItem
                onClick={(event) => {
                  event.stopPropagation()
                  void navigate({
                    to: "/courses/$courseId/settings",
                    params: { courseId: String(course.id) },
                  })
                }}
              >
                <ArchiveRestoreIcon />
                Restaurar
              </DropdownMenuItem>
            ) : null}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      {course.deletedAt ? (
        <span className="absolute right-3 bottom-3 text-[10px] text-muted-foreground">
          Archivado
        </span>
      ) : null}
    </Card>
  )
}

function NewCourseButton() {
  const { openCreate } = useCourseDialog()
  return (
    <Button onClick={openCreate}>
      <PlusIcon />
      Nuevo curso
    </Button>
  )
}

function CoursesIndexInner() {
  const { openCreate } = useCourseDialog()
  const activePeriodId = useSessionStore((state) => state.activePeriodId)
  const [showArchived, setShowArchived] = useState(false)

  const periodId = typeof activePeriodId === "number" ? activePeriodId : -1
  const coursesQuery = useCourses({ status: showArchived ? "archived" : "active", periodId })
  const allQuery = useCourses({ status: "all", periodId })

  const courses = coursesQuery.data ?? []
  const totalInPeriod = allQuery.data?.length ?? 0

  if (!allQuery.isPending && periodId !== -1 && totalInPeriod === 0 && !showArchived) {
    return (
      <div className="flex flex-1 items-center justify-center py-16">
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <PlusIcon />
            </EmptyMedia>
            <EmptyTitle>Sin cursos en este período</EmptyTitle>
            <EmptyDescription>Crea tu primer curso para empezar a trabajar.</EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button onClick={openCreate}>
              <PlusIcon />
              Nuevo curso
            </Button>
          </EmptyContent>
        </Empty>
      </div>
    )
  }

  return (
    <>
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm text-muted-foreground">{courses.length} cursos</span>
        <Button
          size="sm"
          variant={showArchived ? "secondary" : "outline"}
          onClick={() => setShowArchived((current) => !current)}
        >
          {showArchived ? "Ocultar archivados" : "Ver archivados"}
        </Button>
      </div>

      {courses.length === 0 ? (
        <p className="py-10 text-center text-sm text-muted-foreground">
          Sin resultados para este filtro.
        </p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {courses.map((course) => (
            <CourseCard key={course.id} course={course} />
          ))}
        </div>
      )}
    </>
  )
}

export function CoursesIndexPage() {
  const activePeriodId = useSessionStore((state) => state.activePeriodId)

  return (
    <AppShell>
      <CourseDialogProvider key={activePeriodId ?? "no-period"}>
        <div className="flex flex-1 flex-col gap-6 p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <GraduationCapIcon className="size-8 text-primary" />
              <div>
                <h1 className="text-2xl font-bold">Cursos</h1>
                <p className="text-muted-foreground">Tus espacios de trabajo por período</p>
              </div>
            </div>
            <NewCourseButton />
          </div>

          <CoursesIndexInner />
          <CourseDialogs
            defaultPeriodId={typeof activePeriodId === "number" ? activePeriodId : null}
          />
        </div>
      </CourseDialogProvider>
    </AppShell>
  )
}
