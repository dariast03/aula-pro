"use client"

import {
  ChevronDownIcon,
  ChevronRightIcon,
  FolderIcon,
  GripVerticalIcon,
  MoreHorizontalIcon,
  PencilIcon,
  PlusIcon,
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { formatDbError } from "@/lib/db/errors"

import { useDeleteGradeCategory } from "../../hooks/use-delete-grade-category"
import { useReorderGradeCategories } from "../../hooks/use-reorder-grade-categories"
import { useReorderGradeItems } from "../../hooks/use-reorder-grade-items"
import type { GradeCategoryRow, GradeItemRow as GradeItemRowType } from "../../lib/api"
import { CategoryDialog } from "./category-dialog"
import { GradeItemRow } from "./grade-item-row"
import { ItemDialog } from "./item-dialog"

interface GradeCategoryNodeProps {
  moduleId: number
  category: GradeCategoryRow
  childrenCategories: GradeCategoryRow[]
  items: GradeItemRowType[]
  allCategories: GradeCategoryRow[]
  allItems: GradeItemRowType[]
  depth: number
}

export function GradeCategoryNode({
  moduleId,
  category,
  childrenCategories,
  items,
  allCategories,
  allItems,
  depth,
}: GradeCategoryNodeProps) {
  const [collapsed, setCollapsed] = useState(false)
  const [editOpen, setEditOpen] = useState(false)
  const [addSubOpen, setAddSubOpen] = useState(false)
  const [addItemOpen, setAddItemOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)

  const deleteMutation = useDeleteGradeCategory(moduleId)
  const reorderCats = useReorderGradeCategories(moduleId)
  const reorderItems = useReorderGradeItems(moduleId)

  const hasChildren = childrenCategories.length > 0 || items.length > 0

  async function handleDelete() {
    try {
      await deleteMutation.mutateAsync(category.id)
      toast.success("Grupo eliminado")
      setDeleteOpen(false)
    } catch (error) {
      toast.error(formatDbError(error))
    }
  }

  function handleChildCategoryReorder(newOrder: GradeCategoryRow[]) {
    void reorderCats.mutateAsync({
      parentCategoryId: category.id,
      orderedIds: newOrder.map((c) => c.id),
    })
  }

  function handleItemsReorder(newOrder: GradeItemRowType[]) {
    void reorderItems.mutateAsync({
      gradeCategoryId: category.id,
      orderedIds: newOrder.map((i) => i.id),
    })
  }

  return (
    <>
      <SortableItem value={`cat-${category.id}`}>
        <Card className="overflow-hidden py-0">
          <CardContent className="p-0">
            {/* header */}
            <div className="flex items-center gap-1.5 bg-muted/30 px-2 py-2">
              <SortableItemHandle className="cursor-grab p-1 text-muted-foreground hover:text-foreground">
                <GripVerticalIcon className="size-4" />
              </SortableItemHandle>
              {hasChildren ? (
                <button
                  type="button"
                  onClick={() => setCollapsed((v) => !v)}
                  className="rounded p-1 hover:bg-muted"
                  aria-label={collapsed ? "Expandir" : "Colapsar"}
                >
                  {collapsed ? (
                    <ChevronRightIcon className="size-3.5" />
                  ) : (
                    <ChevronDownIcon className="size-3.5" />
                  )}
                </button>
              ) : (
                <span className="w-6" />
              )}
              <FolderIcon className="size-4 shrink-0 text-muted-foreground" />
              <h3 className="flex-1 truncate text-sm font-semibold">{category.name}</h3>
              <Badge variant="secondary" className="hidden font-mono text-xs sm:inline-flex">
                {category.maxScore} pts
              </Badge>
              <Badge variant="outline" className="hidden text-[10px] sm:inline-flex">
                {category.aggregationMethod === "AVERAGE" ? "Promedio" : "Suma"}
              </Badge>

              <Button
                variant="ghost"
                size="icon-sm"
                onClick={() => setEditOpen(true)}
                aria-label="Editar"
              >
                <PencilIcon className="size-3.5" />
              </Button>

              <DropdownMenu>
                <DropdownMenuTrigger
                  render={<Button variant="ghost" size="icon-sm" aria-label="Más opciones" />}
                >
                  <MoreHorizontalIcon className="size-4" />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={() => setAddSubOpen(true)}>
                    <PlusIcon /> Añadir subgrupo
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setAddItemOpen(true)}>
                    <PlusIcon /> Añadir evaluación
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem variant="destructive" onClick={() => setDeleteOpen(true)}>
                    <Trash2Icon /> Eliminar grupo
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>

              <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>¿Eliminar grupo?</DialogTitle>
                    <DialogDescription>
                      Se eliminará &quot;{category.name}&quot;, sus subgrupos, evaluaciones y
                      calificaciones. Esta acción no se puede deshacer.
                    </DialogDescription>
                  </DialogHeader>
                  <DialogFooter>
                    <Button variant="outline" onClick={() => setDeleteOpen(false)}>
                      Cancelar
                    </Button>
                    <Button
                      variant="destructive"
                      onClick={() => void handleDelete()}
                      disabled={deleteMutation.isPending}
                    >
                      Eliminar
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </div>

            {/* children */}
            {!collapsed ? (
              <div
                className="flex flex-col gap-3 px-3 pt-3 pb-3"
                style={{
                  marginLeft: depth > 0 ? 12 : 0,
                  borderLeft: depth > 0 ? "1px solid var(--border)" : undefined,
                  paddingLeft: depth > 0 ? 12 : undefined,
                }}
              >
                {/* subcategories sortable */}
                {childrenCategories.length > 0 ? (
                  <Sortable
                    value={childrenCategories}
                    onValueChange={handleChildCategoryReorder}
                    getItemValue={(c) => `cat-${c.id}`}
                    strategy="vertical"
                    className="flex flex-col gap-3"
                  >
                    {childrenCategories.map((child) => {
                      const grandChildren = allCategories.filter(
                        (c) => c.parentCategoryId === child.id
                      )
                      const childItems = allItems.filter((i) => i.gradeCategoryId === child.id)
                      return (
                        <GradeCategoryNode
                          key={child.id}
                          moduleId={moduleId}
                          category={child}
                          childrenCategories={grandChildren}
                          items={childItems}
                          allCategories={allCategories}
                          allItems={allItems}
                          depth={depth + 1}
                        />
                      )
                    })}
                  </Sortable>
                ) : null}

                {/* items sortable */}
                {items.length > 0 ? (
                  <Sortable
                    value={items}
                    onValueChange={handleItemsReorder}
                    getItemValue={(i) => `item-${i.id}`}
                    strategy="vertical"
                    className="flex flex-col gap-2"
                  >
                    {items.map((item) => (
                      <GradeItemRow key={item.id} moduleId={moduleId} item={item} />
                    ))}
                  </Sortable>
                ) : null}

                {childrenCategories.length === 0 && items.length === 0 ? (
                  <p className="rounded-lg border border-dashed bg-muted/20 px-3 py-6 text-center text-xs text-muted-foreground">
                    Sin contenido. Añade un subgrupo o una evaluación.
                  </p>
                ) : null}

                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={() => setAddSubOpen(true)}>
                    <PlusIcon className="size-3.5" /> Subgrupo
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => setAddItemOpen(true)}>
                    <PlusIcon className="size-3.5" /> Evaluación
                  </Button>
                </div>
              </div>
            ) : null}
          </CardContent>
        </Card>
      </SortableItem>

      <CategoryDialog
        moduleId={moduleId}
        parentCategoryId={category.id}
        open={addSubOpen}
        onOpenChange={setAddSubOpen}
      />
      <CategoryDialog
        moduleId={moduleId}
        parentCategoryId={category.parentCategoryId}
        category={category}
        open={editOpen}
        onOpenChange={setEditOpen}
      />
      <ItemDialog
        moduleId={moduleId}
        gradeCategoryId={category.id}
        open={addItemOpen}
        onOpenChange={setAddItemOpen}
      />
    </>
  )
}
