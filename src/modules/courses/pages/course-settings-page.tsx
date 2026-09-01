import { useParams } from "@tanstack/react-router"
import { ArchiveIcon, ArchiveRestoreIcon } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { formatDbError } from "@/lib/db/errors"

import { useCourse } from "../hooks/use-course"
import { useCourseDialog } from "../hooks/use-course-dialog"
import { useDeleteCourse } from "../hooks/use-delete-course"

export function CourseSettingsPage() {
  const { courseId } = useParams({ from: "/_admin/courses/$courseId" })
  const id = Number(courseId)
  const courseQuery = useCourse(id)
  const deleteMutation = useDeleteCourse()
  const { openEdit } = useCourseDialog()

  const course = courseQuery.data
  const archived = course?.deletedAt != null

  async function handleToggleArchived() {
    if (!course) return
    try {
      await deleteMutation.mutateAsync({ id: course.id, deleted: !archived })
      toast.success(archived ? "Curso restaurado" : "Curso archivado")
    } catch (error) {
      toast.error(formatDbError(error))
    }
  }

  return (
    <div className="flex max-w-2xl flex-col gap-4">
      <Card>
        <CardHeader>
          <CardTitle>General</CardTitle>
          <CardDescription>Información principal del curso.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {courseQuery.isPending ? (
            <>
              <div className="h-5 w-28 animate-pulse rounded bg-muted" />
              <div className="h-9 w-full animate-pulse rounded bg-muted" />
            </>
          ) : course ? (
            <>
              <div className="flex flex-col gap-2">
                <span className="text-sm text-muted-foreground">Nombre del curso</span>
                <p className="rounded-md border bg-muted/40 px-3 py-2 text-sm">{course.name}</p>
              </div>
              <div className="flex flex-col gap-2">
                <span className="text-sm text-muted-foreground">Área</span>
                <p className="rounded-md border bg-muted/40 px-3 py-2 text-sm">
                  {course.courseCategoryName ?? "Sin área"}
                </p>
              </div>
              <div className="flex flex-col gap-2">
                <span className="text-sm text-muted-foreground">Período</span>
                <p className="rounded-md border bg-muted/40 px-3 py-2 text-sm">
                  {course.periodName}
                </p>
              </div>
              <div>
                <Button variant="outline" onClick={() => openEdit(course)}>
                  Editar curso
                </Button>
              </div>
            </>
          ) : null}
        </CardContent>
      </Card>

      <Card className="border-destructive/40">
        <CardHeader>
          <CardTitle className="text-destructive">Zona de riesgo</CardTitle>
          <CardDescription>
            Archivar oculta el curso del listado sin borrar sus datos. Puedes restaurarlo desde
            &quot;Ver archivados&quot; en Cursos.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button
            variant="destructive"
            onClick={() => void handleToggleArchived()}
            disabled={deleteMutation.isPending || !course}
          >
            {archived ? <ArchiveRestoreIcon /> : <ArchiveIcon />}
            {archived ? "Restaurar curso" : "Archivar curso"}
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}
