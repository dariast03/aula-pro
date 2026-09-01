"use client"

import { FolderPlusIcon, PlusIcon } from "lucide-react"
import { useMemo, useState } from "react"
import { toast } from "sonner"

import { Sortable } from "@/components/reui/sortable"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { formatDbError } from "@/lib/db/errors"

import { useGradeStructure } from "../../hooks/use-grade-structure"
import { useReorderGradeCategories } from "../../hooks/use-reorder-grade-categories"
import type { GradeCategoryRow } from "../../lib/api"
import { CategoryDialog } from "./category-dialog"
import { GradeCategoryNode } from "./grade-category-node"

export function GradeStructureTab({ courseId }: { courseId: number }) {
  const structureQuery = useGradeStructure(courseId)
  const reorderCats = useReorderGradeCategories(courseId)
  const [createOpen, setCreateOpen] = useState(false)

  const categories = structureQuery.data?.categories ?? []
  const items = structureQuery.data?.items ?? []

  const rootCategories = useMemo(
    () => categories.filter((c) => c.parentCategoryId === null),
    [categories]
  )

  function handleRootReorder(newOrder: GradeCategoryRow[]) {
    void reorderCats
      .mutateAsync({ parentCategoryId: null, orderedIds: newOrder.map((c) => c.id) })
      .catch((error) => toast.error(formatDbError(error)))
  }

  if (structureQuery.isPending) {
    return <p className="text-sm text-muted-foreground">Cargando estructura…</p>
  }

  if (structureQuery.isError) {
    return (
      <p className="text-sm text-destructive">Error al cargar la estructura de calificaciones.</p>
    )
  }

  return (
    <div className="flex max-w-3xl flex-col gap-4">
      <Card>
        <CardHeader className="flex-row items-center justify-between gap-4 space-y-0">
          <div className="flex flex-col gap-1">
            <CardTitle className="flex items-center gap-2">
              <FolderPlusIcon className="size-4 text-muted-foreground" />
              Estructura de calificaciones
            </CardTitle>
            <CardDescription>
              Organiza grupos y evaluaciones de forma anidada. Arrastra para reordenar, usa el menú
              ⋯ para añadir subgrupos o evaluaciones.
            </CardDescription>
          </div>
          <Button onClick={() => setCreateOpen(true)} size="sm">
            <PlusIcon className="size-4" />
            Nuevo grupo
          </Button>
        </CardHeader>
        <CardContent>
          {rootCategories.length === 0 ? (
            <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed bg-muted/20 px-6 py-12 text-center">
              <p className="max-w-sm text-sm text-muted-foreground">
                Aún no hay grupos. Crea tu primer grupo (ej: “Primer Trimestre”, “Parciales”) y
                dentro añade subgrupos o evaluaciones ilimitadamente.
              </p>
              <Button onClick={() => setCreateOpen(true)} variant="outline" size="sm">
                <PlusIcon className="size-4" /> Crear primer grupo
              </Button>
            </div>
          ) : (
            <Sortable
              value={rootCategories}
              onValueChange={handleRootReorder}
              getItemValue={(c) => `cat-${c.id}`}
              strategy="vertical"
              className="flex flex-col gap-4"
            >
              {rootCategories.map((cat) => {
                const children = categories.filter((c) => c.parentCategoryId === cat.id)
                const catItems = items.filter((i) => i.gradeCategoryId === cat.id)
                return (
                  <GradeCategoryNode
                    key={cat.id}
                    courseId={courseId}
                    category={cat}
                    childrenCategories={children}
                    items={catItems}
                    allCategories={categories}
                    allItems={items}
                    depth={0}
                  />
                )
              })}
            </Sortable>
          )}
        </CardContent>
      </Card>

      <p className="px-1 text-xs text-muted-foreground">
        Tip: el puntaje máximo y el método (Promedio/Suma) del grupo determinan cómo se calcula la
        nota final. Las evaluaciones hijas aportan su puntaje al grupo padre.
      </p>

      <CategoryDialog
        courseId={courseId}
        parentCategoryId={null}
        open={createOpen}
        onOpenChange={setCreateOpen}
      />
    </div>
  )
}
