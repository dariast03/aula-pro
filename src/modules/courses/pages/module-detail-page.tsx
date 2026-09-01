import { useNavigate, useParams } from "@tanstack/react-router"
import {
  ArrowLeftIcon,
  ChevronRightIcon,
  FolderIcon,
  GripVerticalIcon,
  LayersIcon,
  PencilIcon,
  PlusIcon,
  Table2Icon,
  Trash2Icon,
} from "lucide-react"
import { useState } from "react"
import { toast } from "sonner"

import { Sortable, SortableItem, SortableItemHandle } from "@/components/reui/sortable"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { formatDbError } from "@/lib/db/errors"
import { FullPageStatus } from "@/modules/shared"

import { CategoryDialog } from "../components/grade-structure/category-dialog"
import { ItemDialog } from "../components/grade-structure/item-dialog"
import { useCourseModules } from "../hooks/use-course-modules"
import { useDeleteGradeCategory } from "../hooks/use-delete-grade-category"
import { useDeleteGradeItem } from "../hooks/use-delete-grade-item"
import { useGradeStructure } from "../hooks/use-grade-structure"
import { useReorderGradeCategories } from "../hooks/use-reorder-grade-categories"
import { useReorderGradeItems } from "../hooks/use-reorder-grade-items"
import type { GradeCategoryRow, GradeItemRow } from "../lib/api"

function CategoryCard({
  category,
  onOpen,
  onEdit,
  onDelete,
}: {
  category: GradeCategoryRow
  onOpen: () => void
  onEdit: () => void
  onDelete: () => void
}) {
  return (
    <SortableItem value={`cat-${category.id}`}>
      <Card className="py-0">
        <CardContent className="flex items-center gap-3 p-3">
          <SortableItemHandle className="cursor-grab p-1 text-muted-foreground hover:text-foreground">
            <GripVerticalIcon className="size-5" />
          </SortableItemHandle>
          <button
            type="button"
            onClick={onOpen}
            className="flex min-w-0 flex-1 items-center gap-2 rounded-lg px-1 py-1 text-left hover:bg-muted"
          >
            <FolderIcon className="size-5 shrink-0 text-muted-foreground" />
            <span className="min-w-0 flex-1 truncate text-base font-semibold">{category.name}</span>
          </button>
          <Badge variant="secondary" className="font-mono">
            {category.maxScore} pts
          </Badge>
          <Badge variant="outline">
            {category.aggregationMethod === "AVERAGE" ? "Promedio" : "Suma"}
          </Badge>
          <Button
            variant="ghost"
            size="icon"
            onClick={onOpen}
            aria-label={`Abrir ${category.name}`}
          >
            <ChevronRightIcon className="size-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={onEdit}
            aria-label={`Editar ${category.name}`}
          >
            <PencilIcon className="size-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={onDelete}
            aria-label={`Eliminar ${category.name}`}
          >
            <Trash2Icon className="size-4" />
          </Button>
        </CardContent>
      </Card>
    </SortableItem>
  )
}

function ItemRow({
  item,
  onEdit,
  onDelete,
}: {
  item: GradeItemRow
  onEdit: () => void
  onDelete: () => void
}) {
  return (
    <SortableItem value={`item-${item.id}`}>
      <div className="flex items-center gap-2 rounded-xl border bg-card px-2 py-2">
        <SortableItemHandle className="cursor-grab p-1 text-muted-foreground hover:text-foreground">
          <GripVerticalIcon className="size-4" />
        </SortableItemHandle>
        <span className="min-w-0 flex-1 truncate text-sm">{item.name}</span>
        <Badge variant="secondary" className="font-mono">
          {item.maxScore} pts
        </Badge>
        <Button variant="ghost" size="icon-sm" onClick={onEdit} aria-label={`Editar ${item.name}`}>
          <PencilIcon className="size-3.5" />
        </Button>
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={onDelete}
          aria-label={`Eliminar ${item.name}`}
        >
          <Trash2Icon className="size-3.5" />
        </Button>
      </div>
    </SortableItem>
  )
}

export function ModuleDetailPage() {
  const { courseId, moduleId: moduleIdParam } = useParams({
    from: "/_admin/courses/$courseId/modules/$moduleId",
  })
  const courseIdNum = Number(courseId)
  const moduleId = Number(moduleIdParam)
  const navigate = useNavigate()

  const modulesQuery = useCourseModules(courseIdNum)
  const structureQuery = useGradeStructure(moduleId)

  const module = modulesQuery.data?.find((m) => m.id === moduleId)
  const categories = structureQuery.data?.categories ?? []
  const items = structureQuery.data?.items ?? []

  const [stack, setStack] = useState<number[]>([])
  const currentId = stack[stack.length - 1] ?? null
  const currentCategory =
    currentId === null ? null : (categories.find((c) => c.id === currentId) ?? null)

  const levelCategories =
    currentId === null
      ? categories.filter((c) => c.parentCategoryId === null)
      : categories.filter((c) => c.parentCategoryId === currentId)
  const levelItems = currentId === null ? [] : items.filter((i) => i.gradeCategoryId === currentId)

  const reorderCats = useReorderGradeCategories(moduleId)
  const reorderItems = useReorderGradeItems(moduleId)
  const deleteCatMutation = useDeleteGradeCategory(moduleId)
  const deleteItemMutation = useDeleteGradeItem(moduleId)

  const [catCreateOpen, setCatCreateOpen] = useState(false)
  const [catEditing, setCatEditing] = useState<GradeCategoryRow | null>(null)
  const [catEditOpen, setCatEditOpen] = useState(false)
  const [itemCreateOpen, setItemCreateOpen] = useState(false)
  const [itemEditing, setItemEditing] = useState<GradeItemRow | null>(null)
  const [itemEditOpen, setItemEditOpen] = useState(false)
  const [deleteCat, setDeleteCat] = useState<GradeCategoryRow | null>(null)
  const [deleteItem, setDeleteItem] = useState<GradeItemRow | null>(null)

  function pushLevel(categoryId: number) {
    setStack((prev) => [...prev, categoryId])
  }
  function popTo(index: number) {
    setStack((prev) => prev.slice(0, index + 1))
  }
  function goToRoot() {
    setStack([])
  }

  function handleCatReorder(newOrder: GradeCategoryRow[]) {
    void reorderCats
      .mutateAsync({ parentCategoryId: currentId, orderedIds: newOrder.map((c) => c.id) })
      .catch((error) => toast.error(formatDbError(error)))
  }
  function handleItemReorder(newOrder: GradeItemRow[]) {
    void reorderItems
      .mutateAsync({ gradeCategoryId: currentId ?? 0, orderedIds: newOrder.map((i) => i.id) })
      .catch((error) => toast.error(formatDbError(error)))
  }

  async function handleDeleteCategory() {
    if (!deleteCat) return
    try {
      await deleteCatMutation.mutateAsync(deleteCat.id)
      toast.success("Grupo eliminado")
      setDeleteCat(null)
    } catch (error) {
      toast.error(formatDbError(error))
    }
  }
  async function handleDeleteItem() {
    if (!deleteItem) return
    try {
      await deleteItemMutation.mutateAsync(deleteItem.id)
      toast.success("Evaluación eliminada")
      setDeleteItem(null)
    } catch (error) {
      toast.error(formatDbError(error))
    }
  }

  if (modulesQuery.isPending || structureQuery.isPending) {
    return (
      <div className="flex flex-1 flex-col gap-4 p-6">
        <div className="h-5 w-48 animate-pulse rounded bg-muted" />
        <div className="h-24 animate-pulse rounded-xl bg-muted/40" />
        <div className="h-24 animate-pulse rounded-xl bg-muted/40" />
      </div>
    )
  }

  if (!module) {
    return (
      <FullPageStatus
        title="Módulo no encontrado"
        description="Puede haber sido eliminado."
        actionLabel="Volver a Módulos"
        onAction={() => void navigate({ to: "/courses/$courseId/modules", params: { courseId } })}
      />
    )
  }

  const breadcrumb = [
    { label: module.name, index: -1 },
    ...stack.map((id) => ({
      label: categories.find((c) => c.id === id)?.name ?? "…",
      index: stack.indexOf(id),
    })),
  ]

  return (
    <div className="flex flex-1 flex-col gap-6 p-6">
      <nav className="flex flex-wrap items-center gap-1 text-sm text-muted-foreground">
        <Button
          variant="ghost"
          size="sm"
          className="gap-1 px-2"
          onClick={() => void navigate({ to: "/courses/$courseId/modules", params: { courseId } })}
        >
          <ArrowLeftIcon className="size-3.5" />
          Módulos
        </Button>
        <ChevronRightIcon className="size-3.5" />
        {breadcrumb.map((crumb, index) => (
          <span key={crumb.index} className="flex items-center gap-1">
            {index > 0 ? <ChevronRightIcon className="size-3.5" /> : null}
            <Button
              variant={index === breadcrumb.length - 1 ? "ghost" : "link"}
              size="sm"
              className={index === breadcrumb.length - 1 ? "text-foreground" : "px-1"}
              onClick={() => (crumb.index === -1 ? goToRoot() : popTo(crumb.index))}
              disabled={index === breadcrumb.length - 1}
            >
              <span className="max-w-56 truncate">{crumb.label}</span>
            </Button>
          </span>
        ))}
      </nav>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <h1 className="flex items-center gap-2 text-2xl font-bold">
            <LayersIcon className="size-6 text-primary" />
            <span className="truncate">{module.name}</span>
          </h1>
          <p className="text-sm text-muted-foreground">
            {currentCategory
              ? `Contenido de "${currentCategory.name}"`
              : "Grupos de calificaciones del módulo"}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            onClick={() =>
              void navigate({ to: "/grades", search: { courseId: courseIdNum, moduleId } })
            }
          >
            <Table2Icon className="size-4" />
            Ver notas
          </Button>
          {currentCategory ? (
            <>
              <Button onClick={() => setCatCreateOpen(true)}>
                <PlusIcon className="size-4" />
                Nuevo subgrupo
              </Button>
              <Button onClick={() => setItemCreateOpen(true)}>
                <PlusIcon className="size-4" />
                Nueva evaluación
              </Button>
            </>
          ) : (
            <Button onClick={() => setCatCreateOpen(true)}>
              <PlusIcon className="size-4" />
              Nuevo grupo
            </Button>
          )}
        </div>
      </div>

      <div className="flex max-w-3xl flex-col gap-4">
        {levelCategories.length > 0 ? (
          <Sortable
            value={levelCategories}
            onValueChange={handleCatReorder}
            getItemValue={(c) => `cat-${c.id}`}
            strategy="vertical"
            className="flex flex-col gap-3"
          >
            {levelCategories.map((category) => (
              <CategoryCard
                key={category.id}
                category={category}
                onOpen={() => pushLevel(category.id)}
                onEdit={() => {
                  setCatEditing(category)
                  setCatEditOpen(true)
                }}
                onDelete={() => setDeleteCat(category)}
              />
            ))}
          </Sortable>
        ) : null}

        {levelItems.length > 0 ? (
          <Sortable
            value={levelItems}
            onValueChange={handleItemReorder}
            getItemValue={(i) => `item-${i.id}`}
            strategy="vertical"
            className="flex flex-col gap-2"
          >
            {levelItems.map((item) => (
              <ItemRow
                key={item.id}
                item={item}
                onEdit={() => {
                  setItemEditing(item)
                  setItemEditOpen(true)
                }}
                onDelete={() => setDeleteItem(item)}
              />
            ))}
          </Sortable>
        ) : null}

        {levelCategories.length === 0 && levelItems.length === 0 ? (
          <Card className="border-dashed py-0">
            <CardContent className="flex flex-col items-center gap-3 px-6 py-10 text-center">
              <p className="max-w-md text-sm text-muted-foreground">
                {currentCategory
                  ? `"${currentCategory.name}" no tiene contenido todavía. Agrega un subgrupo o una evaluación.`
                  : "Este módulo no tiene grupos todavía. Crea tu primer grupo (ej: “SER”, “SABER”, “HACER”)."}
              </p>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={() => setCatCreateOpen(true)}>
                  <PlusIcon className="size-3.5" />
                  {currentCategory ? "Añadir subgrupo" : "Añadir grupo"}
                </Button>
                {currentCategory ? (
                  <Button variant="outline" size="sm" onClick={() => setItemCreateOpen(true)}>
                    <PlusIcon className="size-3.5" />
                    Añadir evaluación
                  </Button>
                ) : null}
              </div>
            </CardContent>
          </Card>
        ) : null}
      </div>

      <CategoryDialog
        moduleId={moduleId}
        parentCategoryId={currentId}
        open={catCreateOpen}
        onOpenChange={setCatCreateOpen}
      />
      <CategoryDialog
        moduleId={moduleId}
        parentCategoryId={catEditing?.parentCategoryId ?? currentId}
        category={catEditing}
        open={catEditOpen}
        onOpenChange={(open) => {
          setCatEditOpen(open)
          if (!open) setCatEditing(null)
        }}
      />
      <ItemDialog
        moduleId={moduleId}
        gradeCategoryId={currentId ?? 0}
        open={itemCreateOpen}
        onOpenChange={setItemCreateOpen}
      />
      <ItemDialog
        moduleId={moduleId}
        gradeCategoryId={itemEditing?.gradeCategoryId ?? currentId ?? 0}
        item={itemEditing}
        open={itemEditOpen}
        onOpenChange={(open) => {
          setItemEditOpen(open)
          if (!open) setItemEditing(null)
        }}
      />

      <Dialog open={deleteCat !== null} onOpenChange={(open) => !open && setDeleteCat(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>¿Eliminar grupo?</DialogTitle>
            <DialogDescription>
              Se eliminará &quot;{deleteCat?.name}&quot;, sus subgrupos, evaluaciones y
              calificaciones. Esta acción no se puede deshacer.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteCat(null)}>
              Cancelar
            </Button>
            <Button
              variant="destructive"
              onClick={() => void handleDeleteCategory()}
              disabled={deleteCatMutation.isPending}
            >
              Eliminar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={deleteItem !== null} onOpenChange={(open) => !open && setDeleteItem(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>¿Eliminar evaluación?</DialogTitle>
            <DialogDescription>
              Se eliminará &quot;{deleteItem?.name}&quot; y sus calificaciones.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteItem(null)}>
              Cancelar
            </Button>
            <Button
              variant="destructive"
              onClick={() => void handleDeleteItem()}
              disabled={deleteItemMutation.isPending}
            >
              Eliminar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
