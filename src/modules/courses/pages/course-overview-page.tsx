import { useNavigate, useParams } from "@tanstack/react-router"
import { CalendarCheckIcon, UsersIcon } from "lucide-react"

import { Card } from "@/components/ui/card"

import { useCourse } from "../hooks/use-course"

function ActionCard({
  title,
  description,
  icon,
  onClick,
}: {
  title: string
  description: string
  icon: React.ReactNode
  onClick: () => void
}) {
  return (
    <Card
      className="group cursor-pointer py-0 transition-colors hover:border-primary/50"
      onClick={onClick}
    >
      <div className="flex items-center gap-4 p-4">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
          {icon}
        </span>
        <span className="min-w-0">
          <span className="block font-medium">{title}</span>
          <span className="block truncate text-sm text-muted-foreground">{description}</span>
        </span>
      </div>
    </Card>
  )
}

export function CourseOverviewPage() {
  const { courseId } = useParams({ from: "/_admin/courses/$courseId" })
  const navigate = useNavigate()
  const courseQuery = useCourse(Number(courseId))
  const course = courseQuery.data

  const openStudents = () =>
    void navigate({ to: "/courses/$courseId/students", params: { courseId } })
  const openAttendance = () =>
    void navigate({ to: "/courses/$courseId/attendance", params: { courseId } })

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-muted-foreground">
        {course ? `${course.enrolledCount} estudiantes matriculados` : "…"}
      </p>

      <div className="grid gap-3 md:grid-cols-2">
        <ActionCard
          title="Tomar asistencia"
          description={
            course && course.enrolledCount > 0
              ? "Registra la asistencia de hoy"
              : "Matricula estudiantes para poder tomar asistencia"
          }
          icon={<CalendarCheckIcon className="size-5" />}
          onClick={openAttendance}
        />
        <ActionCard
          title="Estudiantes"
          description={
            course && course.enrolledCount > 0
              ? `${course.enrolledCount} matriculados en este curso`
              : "Aún no hay estudiantes matriculados"
          }
          icon={<UsersIcon className="size-5" />}
          onClick={openStudents}
        />
      </div>

      <p className="mt-2 text-xs text-muted-foreground">
        Calificaciones y reportes estarán disponibles pronto.
      </p>
    </div>
  )
}
