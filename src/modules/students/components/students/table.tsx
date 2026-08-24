import { useTable } from "@tanstack/react-table"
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

import { useStudentDialog } from "../../hooks/use-student-dialog"
import { useStudents } from "../../hooks/use-students"
import type { StudentRow } from "../../lib/types"
import { getStudentsColumns } from "./columns"

const DEFAULT_PAGE_SIZE = 50
const SEARCH_DEBOUNCE_MS = 500
const SEARCH_URL_DEBOUNCE = debounce(SEARCH_DEBOUNCE_MS)

const STATUS_FIELDS = ["activo", "archivado"] as const
type StatusValue = (typeof STATUS_FIELDS)[number]
const DEFAULT_STATUS: StatusValue[] = ["activo"]

const SEX_FIELDS = ["M", "F"] as const
type SexValue = (typeof SEX_FIELDS)[number]

const SORT_FIELDS = ["student", "documentNumber"] as const
type SortField = (typeof SORT_FIELDS)[number]

function resolveUpdater<T>(updater: T | ((old: T) => T), old: T): T {
  return typeof updater === "function" ? (updater as (old: T) => T)(old) : updater
}

function resolveStatus(estados: StatusValue[]): "active" | "archived" | "all" {
  const hasActive = estados.includes("activo")
  const hasArchived = estados.includes("archivado")
  if (hasActive && !hasArchived) return "active"
  if (!hasActive && hasArchived) return "archived"
  return "all"
}

function StudentsEmptyState() {
  const { openCreate } = useStudentDialog()
  return (
    <div className="flex flex-1 items-center justify-center py-16">
      <Empty>
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <PlusIcon />
          </EmptyMedia>
          <EmptyTitle>Aún no tienes estudiantes</EmptyTitle>
          <EmptyDescription>
            Carga tu lista una vez y reutilízala en todos tus cursos.
          </EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button onClick={openCreate}>
            <PlusIcon />
            Nuevo estudiante
          </Button>
        </EmptyContent>
      </Empty>
    </div>
  )
}

export function StudentsTable() {
  const { openCreate } = useStudentDialog()

  // Table state synced with the URL: survives reloads and back navigation.
  const [searchTerm, setSearchTerm] = useQueryState("query", parseAsString.withDefault(""))
  const [currentPage, setCurrentPage] = useQueryState("page", parseAsInteger.withDefault(1))
  const [pageSize, setPageSize] = useQueryState(
    "pageSize",
    parseAsInteger.withDefault(DEFAULT_PAGE_SIZE)
  )
  const [sortBy, setSortBy] = useQueryState(
    "sortBy",
    parseAsStringLiteral(SORT_FIELDS).withDefault("student")
  )
  const [sortDir, setSortDir] = useQueryState(
    "sortDir",
    parseAsStringLiteral(["asc", "desc"] as const).withDefault("asc")
  )
  const [estados, setEstados] = useQueryState(
    "estado",
    parseAsArrayOf(parseAsStringLiteral(STATUS_FIELDS)).withDefault([...DEFAULT_STATUS])
  )
  const [sexos, setSexos] = useQueryState(
    "sexo",
    parseAsArrayOf(parseAsStringLiteral(SEX_FIELDS)).withDefault([])
  )

  // The query only re-runs after typing pauses; the URL is not rewritten per keystroke.
  const [debouncedSearchTerm] = useDebounceValue(searchTerm, SEARCH_DEBOUNCE_MS)

  useEffect(() => {
    if (currentPage > 1) {
      void setCurrentPage(1)
    }
  }, [debouncedSearchTerm, estados, sexos]) // oxlint-disable-line react-hooks/exhaustive-deps

  const status = resolveStatus(estados)
  const sex = sexos.length > 0 ? (sexos as Array<"M" | "F">) : undefined
  const studentsQuery = useStudents({ status, sex })
  // Conteo total sin filtros: distingue "no tienes estudiantes" de "no hay
  // resultados para los filtros actuales".
  const allStudentsQuery = useStudents({ status: "all" })
  const data = useMemo(() => studentsQuery.data ?? [], [studentsQuery.data])

  const columns = useMemo(() => getStudentsColumns({}), [])

  const sorting = [{ id: sortBy, desc: sortDir === "desc" }]
  const pageIndex = currentPage - 1

  const table = useTable<DataGridFeatures, StudentRow>({
    features: dataGridFeatures,
    data,
    columns,
    getRowId: (row) => String(row.id),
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

  const hasFilters =
    searchTerm.length > 0 ||
    JSON.stringify(estados) !== JSON.stringify(DEFAULT_STATUS) ||
    sexos.length > 0

  function handleClearFilters() {
    void setSearchTerm("")
    void setEstados([...DEFAULT_STATUS])
    void setSexos([])
  }

  const isEmpty = !allStudentsQuery.isPending && (allStudentsQuery.data?.length ?? 0) === 0

  if (isEmpty) {
    return <StudentsEmptyState />
  }

  return (
    <DataGrid
      table={table}
      recordCount={data.length}
      isLoading={studentsQuery.isPending}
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
              options={[
                { value: "activo", label: "Activos" },
                { value: "archivado", label: "Archivados" },
              ]}
              value={estados}
              onValueChange={(value) => void setEstados((value ?? []) as StatusValue[])}
              multiple
            />
            <DataGridFacetedFilter
              title="Sexo"
              options={[
                { value: "M", label: "Masculino" },
                { value: "F", label: "Femenino" },
              ]}
              value={sexos}
              onValueChange={(value) => void setSexos((value ?? []) as SexValue[])}
              multiple
            />
            <DataGridClearFilter
              table={table}
              hasFilter={hasFilters}
              onClear={() => handleClearFilters()}
            />
          </div>

          <div className="flex items-center gap-2">
            <Button onClick={openCreate}>
              <PlusIcon />
              Nuevo estudiante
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
