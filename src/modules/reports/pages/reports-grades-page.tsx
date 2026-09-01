import {
  BarChart3Icon,
  DownloadIcon,
  EyeIcon,
  FileSpreadsheetIcon,
  FolderIcon,
  ListOrderedIcon,
  LoaderCircleIcon,
  Table2Icon,
} from "lucide-react"
import { useMemo, useState } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { useSessionStore } from "@/lib/stores/session"
import { ExportResultDialog } from "@/modules/attendance/components/export/export-result-dialog"
import {
  DEFAULT_PAGE_SIZE,
  PAGE_SIZE_OPTIONS,
  type ExportPageSizeId,
} from "@/modules/attendance/lib/export/page-sizes"
import { useCourses } from "@/modules/courses/hooks/use-courses"
import { useWorkspaceContext } from "@/modules/shared"

import { GradeReportPreviewDialog } from "../components/grade-report-preview-dialog"
import { useExportGradeReport } from "../hooks/use-export-grade-report"
import { EXPORT_FORMAT_OPTIONS } from "../lib/registry"
import { buildGradeReportModelAsync } from "../lib/run-export"
import type { ExportSuccess, GradeReportModel, GradeReportType, ReportFormat } from "../lib/types"

const REPORT_TYPES: Array<{
  value: GradeReportType
  title: string
  description: string
  icon: typeof ListOrderedIcon
}> = [
  {
    value: "sheets",
    title: "Planilla completa",
    description: "Notas de todos los módulos, estudiante por estudiante, como en pantalla.",
    icon: Table2Icon,
  },
  {
    value: "central",
    title: "Centralizador",
    description: "Un solo cuadro con la nota final de cada módulo y la general por estudiante.",
    icon: ListOrderedIcon,
  },
  {
    value: "stats",
    title: "Estadísticas",
    description: "Totales, varones/mujeres, aprobados y reprobados, promedios y porcentajes.",
    icon: BarChart3Icon,
  },
]

export function ReportsGradesPage() {
  const workspace = useWorkspaceContext()
  const activePeriodId = useSessionStore((state) => state.activePeriodId)
  const periodId = typeof activePeriodId === "number" ? activePeriodId : -1

  const coursesQuery = useCourses({ status: "active", periodId })
  const courses = useMemo(() => coursesQuery.data ?? [], [coursesQuery.data])

  const [courseId, setCourseId] = useState<number | null>(null)
  const [reportType, setReportType] = useState<GradeReportType>("sheets")
  const [format, setFormat] = useState<ReportFormat>("pdf")
  const [pageSize, setPageSize] = useState<ExportPageSizeId>(DEFAULT_PAGE_SIZE)
  const [result, setResult] = useState<ExportSuccess | null>(null)
  const [previewOpen, setPreviewOpen] = useState(false)
  const [previewModel, setPreviewModel] = useState<GradeReportModel | null>(null)
  const [previewLoading, setPreviewLoading] = useState(false)

  const exportMutation = useExportGradeReport()

  const courseName = courses.find((course) => course.id === courseId)?.name ?? ""

  function buildRequest() {
    if (courseId === null) return null
    return {
      format,
      reportType,
      courseId,
      courseName,
      periodName: workspace.data?.periodName ?? null,
      pageSize,
      institutionName: workspace.data?.tenantName ?? "",
      teacherName: workspace.data?.userName ?? null,
      logoUrl: workspace.data?.logoUrl ?? null,
    } as const
  }

  function handleExport() {
    const request = buildRequest()
    if (!request) return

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

  async function handleDebugPreview() {
    const request = buildRequest()
    if (!request) return
    setPreviewLoading(true)
    try {
      const model = await buildGradeReportModelAsync(request)
      setPreviewModel(model)
      setPreviewOpen(true)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "No se pudo generar la vista previa")
    } finally {
      setPreviewLoading(false)
    }
  }

  const canExport = courseId !== null && !exportMutation.isPending

  return (
    <div className="flex flex-1 flex-col gap-6 p-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold">
          <FileSpreadsheetIcon className="size-7 text-primary" />
          Reportes de calificaciones
        </h1>
        <p className="text-muted-foreground">
          Elige el curso y el tipo de reporte para exportarlo a PDF o Excel.
        </p>
      </div>

      {!coursesQuery.isPending && courses.length === 0 ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <FolderIcon />
            </EmptyMedia>
            <EmptyTitle>Sin cursos en este período</EmptyTitle>
            <EmptyDescription>
              Crea un curso y matricula estudiantes para generar reportes.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Curso</CardTitle>
            <CardDescription>Del curso elegido se exportan todos sus módulos.</CardDescription>
          </CardHeader>
          <CardContent>
            <Select
              value={courseId === null ? null : String(courseId)}
              onValueChange={(value) => setCourseId(value ? Number(value) : null)}
              disabled={courses.length === 0}
            >
              <SelectTrigger className="w-full max-w-md">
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
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Tipo de reporte</CardTitle>
          <CardDescription>¿Qué quieres exportar?</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 md:grid-cols-3">
          {REPORT_TYPES.map((type) => {
            const Icon = type.icon
            const active = reportType === type.value
            return (
              <button
                key={type.value}
                type="button"
                onClick={() => setReportType(type.value)}
                className={`flex flex-col items-start gap-2 rounded-2xl border p-4 text-left transition-colors ${
                  active
                    ? "border-primary bg-primary/5 ring-2 ring-primary/30"
                    : "border-border hover:border-primary/50"
                }`}
              >
                <span
                  className={`flex size-10 items-center justify-center rounded-xl ${
                    active ? "bg-primary text-primary-foreground" : "bg-primary/10 text-primary"
                  }`}
                >
                  <Icon className="size-5" />
                </span>
                <span className="font-semibold">{type.title}</span>
                <span className="text-sm text-muted-foreground">{type.description}</span>
              </button>
            )
          })}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Formato y hoja</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-4">
          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium">Formato</span>
            <Select
              value={format}
              onValueChange={(value) => {
                if (value) setFormat(value as ReportFormat)
              }}
            >
              <SelectTrigger className="w-52">
                <SelectValue placeholder="PDF">
                  {(value: string | null) =>
                    EXPORT_FORMAT_OPTIONS.find((option) => option.format === value)?.label ?? "PDF"
                  }
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {EXPORT_FORMAT_OPTIONS.map((option) => (
                  <SelectItem
                    key={option.format}
                    value={option.format}
                    disabled={!option.available}
                  >
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium">Tamaño de hoja</span>
            <Select
              value={pageSize}
              onValueChange={(value) => {
                if (value) setPageSize(value as ExportPageSizeId)
              }}
            >
              <SelectTrigger className="w-52">
                <SelectValue placeholder="Carta">
                  {(value: string | null) =>
                    PAGE_SIZE_OPTIONS.find((option) => option.id === value)?.label ?? "Carta"
                  }
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {PAGE_SIZE_OPTIONS.map((option) => (
                  <SelectItem key={option.id} value={option.id}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-end gap-2">
            <Button
              variant="outline"
              onClick={() => void handleDebugPreview()}
              disabled={!canExport || previewLoading}
            >
              {previewLoading ? <LoaderCircleIcon className="animate-spin" /> : <EyeIcon />}
              Vista previa (DEBUG)
            </Button>
            <Button onClick={handleExport} disabled={!canExport}>
              {exportMutation.isPending ? (
                <LoaderCircleIcon className="animate-spin" />
              ) : (
                <DownloadIcon />
              )}
              {exportMutation.isPending ? "Generando…" : "Exportar reporte"}
            </Button>
          </div>
        </CardContent>
      </Card>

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

      <GradeReportPreviewDialog
        model={previewModel}
        open={previewOpen}
        onOpenChange={(open) => {
          setPreviewOpen(open)
          if (!open) setPreviewModel(null)
        }}
      />
    </div>
  )
}
