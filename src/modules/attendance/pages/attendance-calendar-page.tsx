import { FolderIcon, Settings2Icon, UsersIcon } from "lucide-react"
import { useMemo, useState } from "react"
import type { DateRange, Matcher } from "react-day-picker"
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
import { Skeleton } from "@/components/ui/skeleton"
import { useSessionStore } from "@/lib/stores/session"
import { useAttendanceStatuses } from "@/modules/courses/hooks/use-attendance-statuses"
import { useCourses } from "@/modules/courses/hooks/use-courses"
import { AppShell, useWorkspaceContext } from "@/modules/shared"
import { Route } from "@/routes/attendance/calendar"

import { CalendarSheet } from "../components/calendar-sheet"
import { DateRangePicker } from "../components/date-range-picker"
import { ExportPopover, type ExportPopoverOptions } from "../components/export"
import { ExportResultDialog } from "../components/export/export-result-dialog"
import { MonthSelect } from "../components/month-select"
import { useAttendanceMonth } from "../hooks/use-attendance-month"
import { useCalendarSettings } from "../hooks/use-calendar-settings"
import { useExportAttendance } from "../hooks/use-export-attendance"
import { useSaveAttendanceMonth } from "../hooks/use-save-attendance-month"
import {
  clampMonthToRange,
  dateToIso,
  getVisibleMonthDays,
  groupDaysIntoWeeks,
  isoToDate,
  listMonthOptions,
  monthBoundsIso,
  monthKey,
  recordKey,
  toStatusOptions,
  type MonthOption,
} from "../lib/calendar"
import type { ExportSuccess } from "../lib/export/types"
import type { AttendanceDelete, AttendanceUpsert } from "../lib/types"

function GridSkeleton() {
  return (
    <div className="flex flex-col gap-2">
      {[0, 1, 2, 3, 4].map((index) => (
        <Skeleton key={index} className="h-9 rounded-md" />
      ))}
    </div>
  )
}

function StatusLegend({ statuses }: { statuses: ReturnType<typeof toStatusOptions> }) {
  if (statuses.length === 0) return null
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {statuses.map((status) => (
        <span
          key={status.id}
          className="inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-xs"
        >
          <span
            className="size-2.5 rounded-sm"
            style={{ backgroundColor: status.color ?? undefined }}
            aria-hidden="true"
          />
          <span className="font-semibold uppercase">{status.shortName}</span>
          <span className="text-muted-foreground">{status.name}</span>
        </span>
      ))}
    </div>
  )
}

interface CourseSelectProps {
  courses: Array<{ id: number; name: string }>
  value: number | null
  onValueChange: (courseId: number | null) => void
  className?: string
}

function CourseSelect({ courses, value, onValueChange, className }: CourseSelectProps) {
  return (
    <Select
      value={value === null ? null : String(value)}
      onValueChange={(selected) => {
        if (!selected) {
          onValueChange(null)
        } else {
          onValueChange(Number(selected))
        }
      }}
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

export function AttendanceCalendarPage() {
  const workspace = useWorkspaceContext()
  const activePeriodId = useSessionStore((state) => state.activePeriodId)
  const periodId = typeof activePeriodId === "number" ? activePeriodId : -1

  const coursesQuery = useCourses({ status: "active", periodId })
  const courses = useMemo(() => coursesQuery.data ?? [], [coursesQuery.data])

  const statusesQuery = useAttendanceStatuses()
  const statuses = useMemo(() => toStatusOptions(statusesQuery.data ?? []), [statusesQuery.data])

  const settingsQuery = useCalendarSettings()
  const showWeekends = settingsQuery.data?.showWeekends ?? false

  const search = Route.useSearch()
  const navigate = Route.useNavigate()
  const courseId = search.courseId ?? null
  const setCourseId = (id: number | null) => {
    void navigate({ search: (prev) => ({ ...prev, courseId: id ?? undefined }), replace: true })
  }

  // Rango: por defecto, inicio y fin del período seleccionado.
  const defaultRange = useMemo<DateRange | undefined>(() => {
    const from = workspace.data?.periodStartDate
    const to = workspace.data?.periodEndDate
    if (!from || !to) return undefined
    return { from: isoToDate(from), to: isoToDate(to) }
  }, [workspace.data?.periodStartDate, workspace.data?.periodEndDate])

  const [rangeSelection, setRange] = useState<DateRange | undefined>(undefined)
  const range = rangeSelection ?? defaultRange

  // El rango nunca sale del período activo (previene errores de registro).
  const periodDayMatcher = useMemo<Matcher[] | undefined>(() => {
    const from = workspace.data?.periodStartDate
    const to = workspace.data?.periodEndDate
    if (!from || !to) return undefined
    return [{ before: isoToDate(from), after: isoToDate(to) }]
  }, [workspace.data?.periodStartDate, workspace.data?.periodEndDate])

  const monthOptions = useMemo(() => {
    if (!range?.from || !range?.to) return []
    return listMonthOptions(dateToIso(range.from), dateToIso(range.to))
  }, [range])

  // Mes visible: el actual por defecto, clampeado al rango (derivado, sin efecto).
  const [monthSelection, setMonth] = useState<MonthOption | null>(null)
  const month = useMemo(() => {
    if (!range?.from || !range?.to) return null
    const candidate = monthSelection ?? {
      year: new Date().getFullYear(),
      month: new Date().getMonth() + 1,
    }
    return clampMonthToRange(candidate, dateToIso(range.from), dateToIso(range.to))
  }, [monthSelection, range])

  const days = useMemo(
    () => (month ? getVisibleMonthDays(month.year, month.month, showWeekends) : []),
    [month, showWeekends]
  )
  const weeks = useMemo(() => groupDaysIntoWeeks(days), [days])
  const bounds = month ? monthBoundsIso(month) : null
  const currentMonthKey = month ? monthKey(month) : ""

  const monthQuery = useAttendanceMonth(courseId ?? 0, bounds?.from ?? "", bounds?.to ?? "")
  const saveMutation = useSaveAttendanceMonth()
  const exportMutation = useExportAttendance()
  const [exportResult, setExportResult] = useState<ExportSuccess | null>(null)

  // Meses exportables: los del período seleccionado (o el mes visible sin período).
  const exportMonths = useMemo(() => {
    const from = workspace.data?.periodStartDate
    const to = workspace.data?.periodEndDate
    if (from && to) return listMonthOptions(from, to)
    return month ? [month] : []
  }, [workspace.data?.periodStartDate, workspace.data?.periodEndDate, month])

  const roster = useMemo(() => monthQuery.data?.roster ?? [], [monthQuery.data])
  const records = useMemo(() => monthQuery.data?.records ?? {}, [monthQuery.data])

  /**
   * Draft sin guardar por celda. La clave incluye curso y mes: al cambiar
   * cualquiera de los dos el draft se considera vacío sin efectos ni renders
   * en cascada.
   */
  const stateKey = `${courseId ?? 0}|${currentMonthKey}`
  const [editState, setEditState] = useState<{
    key: string
    edits: Record<string, number | null>
  }>({ key: "", edits: {} })
  const edits = editState.key === stateKey ? editState.edits : {}

  const dirty = Object.keys(edits).length > 0

  function handleEditCell(enrollmentId: number, date: string, statusId: number | null) {
    // Funcional: la edición en lote (selección de celdas) dispara varias
    // llamadas seguidas y cada una debe partir del estado más reciente.
    setEditState((prev) => {
      const base = prev.key === stateKey ? prev.edits : {}
      return { key: stateKey, edits: { ...base, [recordKey(enrollmentId, date)]: statusId } }
    })
  }

  async function handleSave() {
    if (!courseId || !bounds) return
    const upserts: AttendanceUpsert[] = []
    const deletes: AttendanceDelete[] = []
    for (const [key, statusId] of Object.entries(edits)) {
      const separatorIndex = key.indexOf("|")
      const editEnrollmentId = Number(key.slice(0, separatorIndex))
      const editDate = key.slice(separatorIndex + 1)
      if (!Number.isInteger(editEnrollmentId) || editDate.length === 0) continue
      if (statusId === null) deletes.push({ enrollmentId: editEnrollmentId, date: editDate })
      else
        upserts.push({
          enrollmentId: editEnrollmentId,
          date: editDate,
          attendanceStatusId: statusId,
        })
    }

    try {
      await saveMutation.mutateAsync({
        courseId,
        fromIso: bounds.from,
        toIso: bounds.to,
        upserts,
        deletes,
      })
      setEditState({ key: stateKey, edits: {} })
      toast.success(`Asistencia guardada (${upserts.length + deletes.length} cambios)`)
    } catch {
      toast.error("No se pudo guardar la asistencia")
    }
  }

  function handleExport(options: ExportPopoverOptions) {
    if (!courseId || !month) return
    const request = {
      format: options.format,
      scope: options.scope,
      courseId,
      courseName: courses.find((course) => course.id === courseId)?.name ?? "Curso",
      periodName: workspace.data?.periodName ?? null,
      periodFromIso: workspace.data?.periodStartDate ?? null,
      periodToIso: workspace.data?.periodEndDate ?? null,
      currentMonth: month,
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
      loading: "Generando PDF…",
      success: (result) => {
        if (result.outcome === "cancelled") return "Exportación cancelada"
        return "PDF generado"
      },
      error: (error) => (error instanceof Error ? error.message : "No se pudo exportar"),
    })
    void promise.then((result) => {
      if (result.outcome === "saved") setExportResult(result)
    })
  }

  const ready = workspace.data !== undefined && !coursesQuery.isPending
  const showSheet =
    ready && courseId !== null && courses.length > 0 && roster.length > 0 && month !== null

  return (
    <AppShell>
      <div className="flex flex-1 flex-col gap-6 p-6">
        <div>
          <h1 className="text-2xl font-bold">Calendario de asistencia</h1>
          <p className="text-muted-foreground">
            Planilla mensual: escribe la inicial del estado en el día correspondiente.
          </p>
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CourseSelect
              courses={courses}
              value={courseId}
              onValueChange={setCourseId}
              className="w-fit"
            />

            <div className="flex items-center gap-2">
              {dirty ? (
                <span className="text-xs text-muted-foreground">Cambios sin guardar</span>
              ) : null}
              <ExportPopover
                monthsInPeriod={exportMonths}
                exporting={exportMutation.isPending}
                disabled={courseId === null}
                onExport={handleExport}
              />
              <Button onClick={() => void handleSave()} disabled={!dirty || saveMutation.isPending}>
                Guardar
              </Button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <DateRangePicker
                value={range}
                onChange={setRange}
                disabled={periodDayMatcher}
                className="w-72"
              />

              <MonthSelect
                options={monthOptions}
                value={month}
                onValueChange={setMonth}
                className="w-44"
              />
            </div>

            <StatusLegend statuses={statuses} />
          </div>
        </div>

        {!ready ? (
          <GridSkeleton />
        ) : courses.length === 0 ? (
          <Empty className="border">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <FolderIcon />
              </EmptyMedia>
              <EmptyTitle>Sin cursos en este período</EmptyTitle>
              <EmptyDescription>
                Crea un curso y matricula estudiantes para registrar asistencia.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : statuses.length === 0 ? (
          <Empty className="border">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <Settings2Icon />
              </EmptyMedia>
              <EmptyTitle>Sin estados de asistencia</EmptyTitle>
              <EmptyDescription>
                Configura al menos un estado en Asistencia → Ajustes para empezar a marcar.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : courseId === null ? (
          <Empty className="border">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <UsersIcon />
              </EmptyMedia>
              <EmptyTitle>Selecciona un curso</EmptyTitle>
              <EmptyDescription>
                Elige de qué curso quieres ver la planilla de asistencia del mes.
              </EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
              <CourseSelect
                courses={courses}
                value={courseId}
                onValueChange={setCourseId}
                className="w-64"
              />
            </EmptyContent>
          </Empty>
        ) : roster.length === 0 ? (
          <Empty className="border">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <UsersIcon />
              </EmptyMedia>
              <EmptyTitle>Sin estudiantes matriculados</EmptyTitle>
              <EmptyDescription>
                Matricula estudiantes en este curso para ver la planilla de asistencia.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : showSheet ? (
          <CalendarSheet
            days={days}
            weeks={weeks}
            roster={roster}
            statuses={statuses}
            records={records}
            edits={edits}
            disabledBefore={range?.from ?? null}
            disabledAfter={range?.to ?? null}
            resetKey={stateKey}
            onEditCell={handleEditCell}
          />
        ) : (
          <GridSkeleton />
        )}

        {exportResult ? (
          <ExportResultDialog
            open
            onOpenChange={(open) => {
              if (!open) setExportResult(null)
            }}
            fileName={exportResult.fileName}
            filePath={exportResult.filePath}
            bytes={exportResult.bytes}
          />
        ) : null}
      </div>
    </AppShell>
  )
}
