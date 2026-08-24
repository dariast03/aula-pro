import { useNavigate, useParams, useRouterState } from "@tanstack/react-router"
import { ArrowLeftIcon } from "lucide-react"
import type { ReactNode } from "react"

import { Button } from "@/components/ui/button"
import { useSessionStore } from "@/lib/stores/session"
import { AppShell, FullPageStatus } from "@/modules/shared"

import { useCourse } from "../hooks/use-course"
import { CourseDialogProvider } from "../hooks/use-course-dialog"
import { CourseDialogs } from "./course-dialogs"

const NAV_ITEMS = [
  { label: "Resumen", to: (id: string) => `/courses/${id}` },
  { label: "Estudiantes", to: (id: string) => `/courses/${id}/students` },
  { label: "Asistencia", to: (id: string) => `/courses/${id}/attendance` },
  { label: "Calificaciones", to: (id: string) => `/courses/${id}/grades` },
  { label: "Reportes", to: (id: string) => `/courses/${id}/reports` },
  { label: "Ajustes", to: (id: string) => `/courses/${id}/settings` },
] as const

export function CourseLayout({ children }: { children: ReactNode }) {
  const { courseId } = useParams({ from: "/courses/$courseId" })
  const navigate = useNavigate()
  const pathname = useRouterState({ select: (state) => state.location.pathname })
  const courseQuery = useCourse(Number(courseId))
  const activePeriodId = useSessionStore((state) => state.activePeriodId)

  if (courseQuery.isPending) {
    return (
      <AppShell>
        <div className="flex flex-1 flex-col gap-4 p-6">
          <div className="h-5 w-40 animate-pulse rounded bg-muted" />
          <div className="h-8 w-72 animate-pulse rounded bg-muted" />
          <div className="mt-2 h-9 w-full max-w-xl animate-pulse rounded bg-muted" />
        </div>
      </AppShell>
    )
  }

  if (!courseQuery.data) {
    return (
      <AppShell>
        <FullPageStatus
          title="Curso no encontrado"
          description="Puede haber sido eliminado."
          actionLabel="Volver a Cursos"
          onAction={() => void navigate({ to: "/courses" })}
        />
      </AppShell>
    )
  }

  const course = courseQuery.data
  const contextLine = [course.courseCategoryName ?? "Sin área", course.periodName].join(" · ")

  return (
    <AppShell>
      <CourseDialogProvider key={course.id}>
        <CourseDialogs defaultPeriodId={course.periodId ?? activePeriodId} />
        <div className="flex flex-col gap-3 p-6 pb-0">
          <Button
            variant="ghost"
            size="sm"
            className="w-fit gap-1 px-2 text-muted-foreground"
            onClick={() => void navigate({ to: "/courses" })}
          >
            <ArrowLeftIcon className="size-3.5" />
            Cursos
          </Button>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">{course.name}</h1>
            <p className="text-sm text-muted-foreground">{contextLine}</p>
          </div>
          <nav className="-mx-1 flex items-center gap-1 overflow-x-auto border-b">
            {NAV_ITEMS.map((item) => {
              const to = item.to(courseId)
              const isActive =
                item.label === "Resumen"
                  ? pathname === to
                  : pathname.startsWith(to) || pathname.startsWith(`${to}/`)
              return (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => void navigate({ to })}
                  className={
                    isActive
                      ? "border-b-2 border-primary px-3 pt-1.5 pb-2 text-sm font-medium text-primary"
                      : "border-b-2 border-transparent px-3 pt-1.5 pb-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
                  }
                >
                  {item.label}
                </button>
              )
            })}
          </nav>
        </div>

        <div className="flex flex-1 flex-col p-6 pt-4">{children}</div>
      </CourseDialogProvider>
    </AppShell>
  )
}
