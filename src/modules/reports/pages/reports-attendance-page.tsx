import { ClipboardCheckIcon, FolderIcon } from "lucide-react"
import { useMemo, useState } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { useSessionStore } from "@/lib/stores/session"
import {
  ExportPopover,
  type ExportPopoverOptions,
} from "@/modules/attendance/components/export/export-popover"
import { ExportResultDialog } from "@/modules/attendance/components/export/export-result-dialog"
import { useCalendarSettings } from "@/modules/attendance/hooks/use-calendar-settings"
import { useExportAttendance } from "@/modules/attendance/hooks/use-export-attendance"
import { getCourseCategoryInfo } from "@/modules/attendance/lib/api"
import {
  listMonthOptions,
  toStatusOptions,
  type MonthOption,
} from "@/modules/attendance/lib/calendar"
import type { ExportSuccess } from "@/modules/attendance/lib/export/types"
import { useAttendanceStatuses } from "@/modules/courses/hooks/use-attendance-statuses"
import { useCourses } from "@/modules/courses/hooks/use-courses"
import { useWorkspaceContext } from "@/modules/shared"

export function ReportsAttendancePage() {
  const workspace = useWorkspaceContext()
  const activePeriodId = useSessionStore((state) => state.activePeriodId)
  const periodId = typeof activePeriodId === "number" ? activePeriodId : -1

  const coursesQuery = useCourses({ status: "active", periodId })
  const courses = useMemo(() => coursesQuery.data ?? [], [coursesQuery.data])

  const statusesQuery = useAttendanceStatuses()
  const statuses = useMemo(() => toStatusOptions(statusesQuery.data ?? []), [statusesQuery.data])
  const settingsQuery = useCalendarSettings()
  const showWeekends = settingsQuery.data?.showWeekends ?? false

  const [courseId, setCourseId] = useState<number | null>(null)
  const [result, setResult] = useState<ExportSuccess | null>(null)

  const exportMutation = useExportAttendance()

  const courseName = courses.find((course) => course.id === courseId)?.name ?? ""

  const exportMonths = useMemo<MonthOption[]>(() => {
    const from = workspace.data?.periodStartDate
    const to = workspace.data?.periodEndDate
    if (from && to) return listMonthOptions(from, to)
    return []
  }, [workspace.data?.periodStartDate, workspace.data?.periodEndDate])

  async function handleExport(options: ExportPopoverOptions) {
    if (courseId === null) return
    // Nombre "principal" del curso (nivel/área) en vez del nombre generado largo.
    const categoryInfo = await getCourseCategoryInfo(courseId)
    const principalName = categoryInfo?.name ?? courseName
    const request = {
      format: options.format,
      scope: options.scope,
      courseId,
      courseName: principalName,
      periodName: workspace.data?.periodName ?? null,
      periodFromIso: workspace.data?.periodStartDate ?? null,
      periodToIso: workspace.data?.periodEndDate ?? null,
      currentMonth: exportMonths[0] ?? {
        year: new Date().getFullYear(),
        month: new Date().getMonth() + 1,
      },
      customMonths: options.customMonths,
      blankValues: options.blankValues,
      blankRows: options.blankRows,
      showWeekends,
      statuses,
      pageSize: options.pageSize,
      institutionName: workspace.data?.tenantName ?? "",
      teacherName: workspace.data?.userName ?? null,
      logoUrl: workspace.data?.logoUrl ?? null,
    } as const

    const promise = exportMutation.mutateAsync(request)
    toast.promise(promise, {
      loading: "Generando reporte…",
      success: (res) => (res.outcome === "saved" ? "Reporte generado" : "Exportación cancelada"),
      error: (error) => (error instanceof Error ? error.message : "No se pudo generar el reporte"),
    })
    void promise.then((res) => {
      if (res.outcome === "saved") setResult(res)
    })
  }

  const ready = workspace.data !== undefined && !coursesQuery.isPending

  return (
    <div className="flex flex-1 flex-col gap-6 p-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold">
          <ClipboardCheckIcon className="size-7 text-primary" />
          Reportes de asistencia
        </h1>
        <p className="text-muted-foreground">
          Exporta la planilla mensual de asistencia de un curso en formato tabla.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Select
          value={courseId === null ? null : String(courseId)}
          onValueChange={(value) => setCourseId(value ? Number(value) : null)}
          disabled={courses.length === 0}
        >
          <SelectTrigger className="w-64">
            <SelectValue placeholder="Seleccionar un curso">
              {(selected: string | null) =>
                courses.find((course) => String(course.id) === selected)?.name ??
                "Seleccionar un curso"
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

        <ExportPopover
          monthsInPeriod={exportMonths}
          exporting={exportMutation.isPending}
          disabled={courseId === null}
          onExport={handleExport}
        />
        {exportMutation.isPending ? (
          <Button variant="ghost" disabled>
            Generando…
          </Button>
        ) : null}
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
              Crea un curso y matricula estudiantes para generar reportes de asistencia.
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
            <EmptyDescription>
              Elige el curso para exportar su planilla de asistencia.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : null}

      {result ? (
        <ExportResultDialog
          open
          onOpenChange={(open) => {
            if (!open) setResult(null)
          }}
          fileName={result.fileName}
          filePath={result.filePath}
          bytes={result.bytes}
        />
      ) : null}
    </div>
  )
}
