import { useNavigate, useParams } from "@tanstack/react-router"
import { useTable } from "@tanstack/react-table"
import type { ColumnDef } from "@tanstack/react-table"
import { PlusIcon } from "lucide-react"
import {
  debounce,
  parseAsArrayOf,
  parseAsInteger,
  parseAsString,
  parseAsStringLiteral,
  useQueryState,
} from "nuqs"
import { useEffect, useMemo } from "react"
import { useDebounceValue } from "usehooks-ts"

import {
  DataGrid,
  DataGridContainer,
  dataGridFeatures,
  type DataGridFeatures,
} from "@/components/reui/data-grid/data-grid"
import { DataGridColumnHeader } from "@/components/reui/data-grid/data-grid-column-header"
import { DataGridPagination } from "@/components/reui/data-grid/data-grid-pagination"
import { DataGridScrollArea } from "@/components/reui/data-grid/data-grid-scroll-area"
import { DataGridTable } from "@/components/reui/data-grid/data-grid-table"
import { DataGridClearFilter } from "@/components/reui/data-grid/filters/data-grid-clear-filter"
import { DataGridFacetedFilter } from "@/components/reui/data-grid/filters/data-grid-faceted-filter"
import { DataGridSearchFilter } from "@/components/reui/data-grid/filters/data-grid-search-filter"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { formatStudentName } from "@/modules/students/lib/name"

import { useEnrollmentStatuses } from "../hooks/use-enrollment-statuses"
import { useEnrollments } from "../hooks/use-enrollments"
import type { EnrollmentRow } from "../lib/types"

const SEARCH_DEBOUNCE_MS = 500
const SEARCH_URL_DEBOUNCE = debounce(SEARCH_DEBOUNCE_MS)

const SORT_FIELDS = ["student", "documentNumber"] as const
type SortField = (typeof SORT_FIELDS)[number]

function resolveUpdater<T>(updater: T | ((old: T) => T), old: T): T {
  return typeof updater === "function" ? (updater as (old: T) => T)(old) : updater
}

export function getCourseStudentColumns(): ColumnDef<DataGridFeatures, EnrollmentRow>[] {
  return [
    {
      id: "student",
      accessorFn: (row) => formatStudentName(row),
      header: ({ column }) => <DataGridColumnHeader column={column} title="Estudiante" />,
      cell: ({ row }) => <span className="font-medium">{formatStudentName(row.original)}</span>,
    },
    {
      accessorKey: "documentNumber",
      id: "documentNumber",
      header: ({ column }) => <DataGridColumnHeader column={column} title="CI" />,
      cell: ({ row }) => row.original.documentNumber ?? "—",
    },
    {
      id: "statusName",
      accessorFn: (row) => row.statusName,
      header: ({ column }) => <DataGridColumnHeader column={column} title="Estado" />,
      cell: ({ row }) => row.original.statusName,
    },
  ]
}

export function CourseStudentsPage() {
  const { courseId } = useParams({ from: "/_admin/courses/$courseId/students" })
  return <CourseStudentsTable courseId={Number(courseId)} />
}

function CourseStudentsTable({ courseId }: { courseId: number }) {
  const navigate = useNavigate()

  // Table state synced with the URL: survives reloads and back navigation.
  const [searchTerm, setSearchTerm] = useQueryState("query", parseAsString.withDefault(""))
  const [currentPage, setCurrentPage] = useQueryState("page", parseAsInteger.withDefault(1))
  const [pageSize, setPageSize] = useQueryState("pageSize", parseAsInteger.withDefault(50))
  const [sortBy, setSortBy] = useQueryState(
    "sortBy",
    parseAsStringLiteral(SORT_FIELDS).withDefault("student")
  )
  const [sortDir, setSortDir] = useQueryState(
    "sortDir",
    parseAsStringLiteral(["asc", "desc"] as const).withDefault("asc")
  )
  const [statuses, setStatuses] = useQueryState(
    "estado",
    parseAsArrayOf(parseAsString).withDefault([])
  )

  // The query only re-runs after typing pauses; the URL is not rewritten per keystroke.
  const [debouncedSearchTerm] = useDebounceValue(searchTerm, SEARCH_DEBOUNCE_MS)

  useEffect(() => {
    if (currentPage > 1) {
      void setCurrentPage(1)
    }
  }, [debouncedSearchTerm, statuses]) // oxlint-disable-line react-hooks/exhaustive-deps

  const enrollmentsQuery = useEnrollments(courseId, {
    statuses: statuses.length > 0 ? statuses : undefined,
  })
  const allEnrollmentsQuery = useEnrollments(courseId)
  const statusCatalogQuery = useEnrollmentStatuses()

  const data = useMemo(() => enrollmentsQuery.data ?? [], [enrollmentsQuery.data])
  const totalInCourse = allEnrollmentsQuery.data?.length ?? 0

  function openAdd() {
    void navigate({ to: "/courses/$courseId/add-students", params: { courseId: String(courseId) } })
  }

  const columns = useMemo(() => getCourseStudentColumns(), [])

  const sorting = [{ id: sortBy, desc: sortDir === "desc" }]
  const pageIndex = currentPage - 1

  const table = useTable<DataGridFeatures, EnrollmentRow>({
    features: dataGridFeatures,
    data,
    columns,
    getRowId: (row) => String(row.enrollmentId),
    state: {
      globalFilter: debouncedSearchTerm,
      pagination: { pageIndex, pageSize },
      sorting,
    },
    onGlobalFilterChange: (updater) => {
      const next = resolveUpdater(updater, debouncedSearchTerm)
      void setSearchTerm(next, {
        limitUrlUpdates: next === "" ? undefined : SEARCH_URL_DEBOUNCE,
      })
    },
    onPaginationChange: (updater) => {
      const next = resolveUpdater(updater, { pageIndex, pageSize })
      void setCurrentPage(next.pageIndex + 1)
      void setPageSize(next.pageSize)
    },
    onSortingChange: (updater) => {
      const next = resolveUpdater(updater, sorting)
      const first = next[0]
      if (!first) {
        void setSortBy("student")
        void setSortDir("asc")
        return
      }
      void setSortBy(first.id as SortField)
      void setSortDir(first.desc ? "desc" : "asc")
    },
  })

  const statusOptions = useMemo(() => {
    const seen = new Set<string>()
    const unique: Array<{ value: string; label: string }> = []
    for (const status of statusCatalogQuery.data ?? []) {
      if (!seen.has(status.name)) {
        seen.add(status.name)
        unique.push({ value: status.name, label: status.name })
      }
    }
    return unique
  }, [statusCatalogQuery.data])

  const hasFilters = searchTerm.length > 0 || statuses.length > 0

  if (!allEnrollmentsQuery.isPending && totalInCourse === 0) {
    return (
      <div className="flex flex-1 items-center justify-center py-16">
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <PlusIcon />
            </EmptyMedia>
            <EmptyTitle>No hay estudiantes matriculados</EmptyTitle>
            <EmptyDescription>
              Agrega estudiantes a este curso para empezar a tomar asistencia y gestionar su
              progreso.
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button onClick={openAdd}>Agregar estudiantes</Button>
          </EmptyContent>
        </Empty>
      </div>
    )
  }

  return (
    <DataGrid
      table={table}
      recordCount={data.length}
      isLoading={enrollmentsQuery.isPending}
      emptyMessage="Sin resultados para tu búsqueda"
    >
      <Card className="w-full gap-3 py-0">
        <CardHeader className="flex items-center justify-between px-3.5 py-2">
          <div className="flex items-center gap-2.5">
            <DataGridSearchFilter
              table={table}
              value={searchTerm}
              onChange={(value) =>
                void setSearchTerm(value, {
                  limitUrlUpdates: value === "" ? undefined : SEARCH_URL_DEBOUNCE,
                })
              }
              placeholder="Buscar estudiante…"
              className="w-48"
            />
            <DataGridFacetedFilter
              title="Estado"
              options={statusOptions}
              value={statuses}
              onValueChange={(value) => void setStatuses(value ?? [])}
              multiple
            />
            <DataGridClearFilter
              table={table}
              hasFilter={hasFilters}
              onClear={() => {
                void setSearchTerm("")
                void setStatuses([])
              }}
            />
          </div>

          <div className="flex items-center gap-2">
            <Button onClick={openAdd}>
              <PlusIcon />
              Agregar estudiantes
            </Button>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <Card className="p-0">
            <DataGridContainer>
              <DataGridScrollArea>
                <DataGridTable />
              </DataGridScrollArea>
            </DataGridContainer>
          </Card>
        </CardContent>
        <CardFooter className="border-none bg-transparent! px-3.5 py-2">
          <DataGridPagination />
        </CardFooter>
      </Card>
    </DataGrid>
  )
}
