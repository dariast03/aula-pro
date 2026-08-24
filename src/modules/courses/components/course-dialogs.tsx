import { useForm } from "@tanstack/react-form"
import { useQuery } from "@tanstack/react-query"
import { useNavigate } from "@tanstack/react-router"
import { useStore } from "@tanstack/react-store"
import { LoaderCircleIcon } from "lucide-react"
import { useMemo } from "react"
import { toast } from "sonner"

import {
  Cascader,
  CascaderContent,
  CascaderEmpty,
  CascaderList,
  CascaderPanel,
  CascaderStatus,
  CascaderTrigger,
} from "@/components/reui/cascader/cascader"
import { CascaderItems } from "@/components/reui/cascader/cascader-item"
import {
  CascaderBreadcrumb,
  CascaderInput,
  CascaderNav,
  CascaderValue,
} from "@/components/reui/cascader/cascader-nav"
import type { CascaderNode } from "@/components/reui/cascader/cascader-types"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { formatDbError } from "@/lib/db/errors"
import { listPeriods } from "@/modules/shared/lib/api"

import { useCourseDialog } from "../hooks/use-course-dialog"
import { useCreateCourse } from "../hooks/use-create-course"
import { useUpdateCourse } from "../hooks/use-update-course"
import { listActiveAreas } from "../lib/api"
import type { CourseRow } from "../lib/types"

interface AreaFlatRow {
  id: number
  name: string
  parentCategoryId: number | null
}

type AreaNode = CascaderNode & { parentCategoryId: number | null }

function buildAreaTree(rows: AreaFlatRow[]): CascaderNode[] {
  const nodesById = new Map<number, AreaNode>()

  for (const row of rows) {
    nodesById.set(row.id, {
      value: String(row.id),
      label: row.name,
      parentCategoryId: row.parentCategoryId,
    })
  }

  const roots: AreaNode[] = []
  for (const node of nodesById.values()) {
    const parent = node.parentCategoryId !== null ? nodesById.get(node.parentCategoryId) : undefined
    if (parent) {
      ;(parent.children ??= []).push(node)
    } else {
      roots.push(node)
    }
  }

  for (const node of nodesById.values()) {
    if (node.children) {
      node.children.sort((a, b) => a.label.localeCompare(b.label))
      if (node.children.length === 0) delete node.children
    }
  }

  return roots.sort((a, b) => a.label.localeCompare(b.label))
}

/** Etiquetas del área seleccionada recorriendo sus ancestros (raíz → hoja). */
function areaPathLabels(categoryId: number, rows: AreaFlatRow[]): string[] {
  const byId = new Map(rows.map((row) => [row.id, row]))
  const labels: string[] = []
  let current = byId.get(categoryId)
  let guard = 0
  while (current && guard < 20) {
    labels.unshift(current.name)
    current = current.parentCategoryId !== null ? byId.get(current.parentCategoryId) : undefined
    guard += 1
  }
  return labels
}

interface AreaCascaderFieldProps {
  items: CascaderNode[]
  value: number | null
  onChange: (value: number | null) => void
}

function AreaCascaderField({ items, value, onChange }: AreaCascaderFieldProps) {
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor="course-area" required>
        Curso
      </Label>
      <Cascader
        items={items}
        value={value === null ? "" : String(value)}
        onValueChange={(nextValue) =>
          onChange(nextValue === "" || nextValue === undefined ? null : Number(nextValue))
        }
      >
        <CascaderTrigger
          id="course-area"
          aria-label="Curso"
          render={<Button variant="outline" className="w-full justify-between font-normal" />}
        >
          <CascaderValue placeholder="Selecciona área y nivel…" maxSegments={3} />
        </CascaderTrigger>
        <CascaderContent className="w-80">
          <CascaderPanel>
            <CascaderNav>
              <CascaderInput />
            </CascaderNav>
            <CascaderBreadcrumb />
            <CascaderEmpty />
            <CascaderList>
              <CascaderItems />
            </CascaderList>
            <CascaderStatus />
          </CascaderPanel>
        </CascaderContent>
      </Cascader>
    </div>
  )
}

export function CourseDialogs({ defaultPeriodId }: { defaultPeriodId: number | null }) {
  const { open, currentRow, setOpen } = useCourseDialog()
  const navigate = useNavigate()

  return (
    <Dialog open={open !== null} onOpenChange={(nextOpen) => setOpen(nextOpen ? open : null)}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{open === "edit" ? "Editar curso" : "Nuevo curso"}</DialogTitle>
          <DialogDescription>
            Los estudiantes, asistencia y notas se administran dentro del curso.
          </DialogDescription>
        </DialogHeader>
        {open !== null ? (
          <CourseFormDialogBody
            key={`${open}-${currentRow?.id ?? "create"}`}
            mode={open}
            row={currentRow}
            defaultPeriodId={defaultPeriodId}
            onOpenChange={setOpen}
            onCreated={(id) =>
              void navigate({ to: "/courses/$courseId", params: { courseId: String(id) } })
            }
          />
        ) : null}
      </DialogContent>
    </Dialog>
  )
}

interface CourseFormDialogBodyProps {
  mode: "create" | "edit"
  row: CourseRow | null
  defaultPeriodId: number | null
  onOpenChange: (open: "create" | "edit" | null) => void
  onCreated?: (id: number) => void
}

function CourseFormDialogBody({
  mode,
  row,
  defaultPeriodId,
  onOpenChange,
  onCreated,
}: CourseFormDialogBodyProps) {
  const isEdit = mode === "edit"
  const createMutation = useCreateCourse()
  const updateMutation = useUpdateCourse()
  const busy = createMutation.isPending || updateMutation.isPending

  const areasQuery = useQuery({
    queryKey: ["courses", "active-areas"],
    queryFn: listActiveAreas,
    staleTime: Infinity,
  })
  const periodsQuery = useQuery({
    queryKey: ["shared", "periods"],
    queryFn: listPeriods,
    staleTime: Infinity,
  })

  const areas = useMemo(() => areasQuery.data ?? [], [areasQuery.data])
  const items = useMemo(() => buildAreaTree(areas), [areas])
  const activePeriod = useMemo(
    () => periodsQuery.data?.find((period) => period.id === defaultPeriodId) ?? null,
    [periodsQuery.data, defaultPeriodId]
  )

  function generateName(categoryId: number | null): string {
    if (categoryId === null) return ""
    const labels = areaPathLabels(categoryId, areas)
    return [...labels, activePeriod?.name ?? ""].filter(Boolean).join(" / ")
  }

  const form = useForm({
    defaultValues: {
      courseCategoryId: row?.courseCategoryId ?? null,
      name: row?.name ?? "",
    },
    onSubmit: async ({ value }) => {
      if (value.courseCategoryId === null) {
        toast.error("Selecciona un curso")
        return
      }
      try {
        if (isEdit && row) {
          await updateMutation.mutateAsync({
            id: row.id,
            name: value.name.trim(),
            courseCategoryId: value.courseCategoryId,
            periodId: defaultPeriodId as number,
          })
          toast.success("Curso actualizado")
          onOpenChange(null)
        } else {
          const newId = await createMutation.mutateAsync({
            name: value.name.trim(),
            courseCategoryId: value.courseCategoryId,
            periodId: defaultPeriodId as number,
          })
          toast.success("Curso creado")
          onCreated?.(newId)
        }
      } catch (error) {
        toast.error(formatDbError(error))
      }
    },
  })

  // Suscripciones reactivas: leer form.state directo NO dispara re-render en v1.
  const selectedCategoryId = useStore(form.baseStore, (state) => state.values.courseCategoryId)
  const courseName = useStore(form.baseStore, (state) => state.values.name)

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault()
        event.stopPropagation()
        void form.handleSubmit()
      }}
    >
      <form.Field
        name="courseCategoryId"
        listeners={{
          onChange: ({ value }) => {
            form.setFieldValue("name", generateName(value))
          },
        }}
      >
        {(field) => (
          <AreaCascaderField
            items={items}
            value={field.state.value}
            onChange={(next) => field.handleChange(next)}
          />
        )}
      </form.Field>

      <div className="flex flex-col gap-2">
        <Label required>Período</Label>
        <div className="rounded-md border bg-muted/40 px-3 py-2 text-sm">
          {activePeriod?.name ?? (
            <span className="text-destructive">No hay período activo en la sesión.</span>
          )}
        </div>
      </div>

      <form.Field
        name="name"
        validators={{
          onChange: ({ value }) =>
            value.trim().length === 0 ? "El nombre del curso es obligatorio" : undefined,
        }}
      >
        {(field) => (
          <div className="flex flex-col gap-2">
            <Label htmlFor={field.name} required>
              Nombre
            </Label>
            <Input
              id={field.name}
              name={field.name}
              placeholder="Se genera al seleccionar el curso…"
              value={field.state.value}
              onBlur={field.handleBlur}
              onChange={(event) => field.handleChange(event.target.value)}
            />
            {field.state.meta.isTouched && field.state.meta.errors.length > 0 ? (
              <p className="text-sm text-destructive">{field.state.meta.errors[0]}</p>
            ) : null}
          </div>
        )}
      </form.Field>

      <DialogFooter className="mt-2">
        <Button type="button" variant="ghost" onClick={() => onOpenChange(null)} disabled={busy}>
          Cancelar
        </Button>
        <Button
          type="submit"
          disabled={busy || selectedCategoryId === null || courseName.trim().length === 0}
        >
          {busy ? <LoaderCircleIcon className="animate-spin" /> : null}
          {isEdit ? "Guardar cambios" : "Crear curso"}
        </Button>
      </DialogFooter>
    </form>
  )
}
