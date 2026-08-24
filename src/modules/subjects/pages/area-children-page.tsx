import { useNavigate, useParams } from "@tanstack/react-router"
import {
  ArrowLeftIcon,
  ChevronRightIcon,
  LayersIcon,
  LoaderCircleIcon,
  PlusIcon,
} from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { Skeleton } from "@/components/ui/skeleton"
import { AppShell, FullPageStatus } from "@/modules/shared"

import { CategoryDialogs } from "../components/categories/dialogs"
import { CategoriesRowActions } from "../components/categories/row-actions"
import { useCategories } from "../hooks/use-categories"
import { useCategory } from "../hooks/use-category"
import { CategoryDialogProvider, useCategoryDialog } from "../hooks/use-category-dialog"
import { foregroundFor } from "../lib/color"
import type { CategoryRow } from "../lib/types"

function AreaChildrenCard({ row }: { row: CategoryRow }) {
  const foreground = foregroundFor(row.color)

  return (
    <Card
      className="relative py-0 transition-colors hover:border-primary/50"
      style={row.color ? { backgroundColor: row.color, color: foreground } : undefined}
    >
      <CardContent className="flex min-h-24 flex-col justify-between gap-2 p-4">
        <div className="flex items-start justify-between gap-2">
          <span className="min-w-0 truncate pr-6 text-base font-semibold">{row.name}</span>
          <CategoriesRowActions row={row} />
        </div>
        {row.deletedAt ? (
          <Badge
            variant="outline"
            className="w-fit border-current bg-transparent"
            style={row.color ? { color: foreground } : undefined}
          >
            Archivada
          </Badge>
        ) : null}
      </CardContent>
    </Card>
  )
}

function AreaChildrenContent({ parentId }: { parentId: number }) {
  const parentQuery = useCategory(parentId)
  const childrenQuery = useCategories({ status: "all", parentId })
  const { openCreate } = useCategoryDialog()

  if (parentQuery.isPending || childrenQuery.isPending) {
    return (
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {[0, 1, 2, 3].map((index) => (
          <Skeleton key={index} className="h-24 rounded-xl" />
        ))}
      </div>
    )
  }

  if (!parentQuery.data) {
    return (
      <FullPageStatus
        icon={<LayersIcon className="size-8 text-muted-foreground" />}
        title="Área no encontrada"
        description="Puede haber sido eliminada en otro equipo."
      />
    )
  }

  const children = childrenQuery.data ?? []

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-1.5 text-lg font-semibold">
          <span className="truncate">{parentQuery.data.name}</span>
          {parentQuery.data.deletedAt ? <Badge variant="outline">Archivada</Badge> : null}
        </div>
        <Button onClick={openCreate}>
          {childrenQuery.isFetching ? <LoaderCircleIcon className="animate-spin" /> : <PlusIcon />}
          Nuevo nivel
        </Button>
      </div>

      {children.length === 0 ? (
        <div className="flex flex-1 items-center justify-center py-16">
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <LayersIcon />
              </EmptyMedia>
              <EmptyTitle>Sin niveles</EmptyTitle>
              <EmptyDescription>
                Agrega niveles bajo esta área si los necesitas, o déjala vacía.
              </EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
              <Button onClick={openCreate}>
                <PlusIcon />
                Nuevo nivel
              </Button>
            </EmptyContent>
          </Empty>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {children.map((child) => (
            <AreaChildrenCard key={child.id} row={child} />
          ))}
        </div>
      )}
    </>
  )
}

export function AreaChildrenPage() {
  const { categoryId } = useParams({ from: "/subjects/$categoryId" })
  const navigate = useNavigate()
  const parentId = Number(categoryId)

  const valid = Number.isInteger(parentId) && parentId > 0

  return (
    <AppShell>
      {valid ? (
        <CategoryDialogProvider key={categoryId}>
          <div className="flex flex-1 flex-col gap-6 p-6">
            <nav className="flex items-center gap-1 text-sm text-muted-foreground">
              <Button
                variant="ghost"
                size="sm"
                className="gap-1 px-2"
                onClick={() => void navigate({ to: "/subjects" })}
              >
                <ArrowLeftIcon className="size-3.5" />
                Áreas
              </Button>
              <ChevronRightIcon className="size-3.5" />
              <span className="truncate text-foreground">Niveles</span>
            </nav>

            <AreaChildrenContent parentId={parentId} />

            <CategoryDialogs parentCategoryId={parentId} />
          </div>
        </CategoryDialogProvider>
      ) : (
        <FullPageStatus title="Área inválida" busy />
      )}
    </AppShell>
  )
}
