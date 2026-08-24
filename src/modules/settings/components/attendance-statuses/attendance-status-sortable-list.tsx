import {
  DndContext,
  closestCenter,
  type DragEndEvent,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core"
import {
  SortableContext,
  arrayMove,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"
import { GripVerticalIcon, PencilIcon, Trash2Icon } from "lucide-react"
import { useEffect, useState } from "react"
import { toast } from "sonner"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { formatDbError } from "@/lib/db/errors"
import { useAttendanceStatuses } from "@/modules/courses/hooks/use-attendance-statuses"
import { useDeleteAttendanceStatus } from "@/modules/courses/hooks/use-delete-attendance-status"
import { useReorderAttendanceStatuses } from "@/modules/courses/hooks/use-reorder-attendance-statuses"

interface SortableItemProps {
  status: {
    id: number
    name: string
    shortName: string | null
    color: string | null
    sortOrder: number
  }
  onEdit: (status: {
    id: number
    name: string
    shortName: string | null
    color: string | null
  }) => void
}

function SortableItem({ status, onEdit }: SortableItemProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: status.id,
  })
  const deleteMutation = useDeleteAttendanceStatus()

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  }

  async function handleDelete() {
    try {
      await deleteMutation.mutateAsync(status.id)
      toast.success("Estado eliminado")
    } catch (error) {
      toast.error(formatDbError(error))
    }
  }

  return (
    <Card ref={setNodeRef} style={style} className="py-0">
      <CardContent className="flex items-center gap-3 p-3">
        <button
          type="button"
          className="cursor-grab touch-none p-1 text-muted-foreground hover:text-foreground"
          {...attributes}
          {...listeners}
          aria-label="Arrastrar para reordenar"
        >
          <GripVerticalIcon className="size-4" />
        </button>

        <span
          className="size-6 shrink-0 rounded-md border"
          style={{ backgroundColor: status.color ?? "transparent" }}
          aria-hidden="true"
        />

        <div className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-sm font-medium">
            {status.name} ({status.shortName})
          </span>
        </div>

        {status.shortName ? <Badge variant="secondary">{status.shortName}</Badge> : null}

        <Button variant="ghost" size="icon-sm" onClick={() => onEdit(status)} aria-label="Editar">
          <PencilIcon className="size-3.5" />
        </Button>
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={() => void handleDelete()}
          disabled={deleteMutation.isPending}
          aria-label="Eliminar"
        >
          <Trash2Icon className="size-3.5" />
        </Button>
      </CardContent>
    </Card>
  )
}

export function AttendanceStatusSortableList({
  onEdit,
}: {
  onEdit: (status: {
    id: number
    name: string
    shortName: string | null
    color: string | null
  }) => void
}) {
  const statusesQuery = useAttendanceStatuses()
  const reorderMutation = useReorderAttendanceStatuses()
  const [items, setItems] = useState<
    Array<{
      id: number
      name: string
      shortName: string | null
      color: string | null
      sortOrder: number
    }>
  >([])

  const sensors = useSensors(useSensor(PointerSensor))

  useEffect(() => {
    if (statusesQuery.data) {
      setItems(statusesQuery.data)
    }
  }, [statusesQuery.data])

  if (statusesQuery.isPending) {
    return <p className="text-sm text-muted-foreground">Cargando estados…</p>
  }

  if (items.length === 0) {
    return (
      <p className="py-8 text-center text-sm text-muted-foreground">Sin estados configurados.</p>
    )
  }

  async function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event
    if (!over || active.id === over.id) return

    const oldIndex = items.findIndex((item) => item.id === active.id)
    const newIndex = items.findIndex((item) => item.id === over.id)
    if (oldIndex === -1 || newIndex === -1) return

    const newItems = arrayMove(items, oldIndex, newIndex)
    setItems(newItems)

    try {
      await reorderMutation.mutateAsync(newItems.map((item) => item.id))
    } catch (error) {
      toast.error(formatDbError(error))
      setItems(statusesQuery.data ?? [])
    }
  }

  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
      <SortableContext items={items.map((item) => item.id)} strategy={verticalListSortingStrategy}>
        <div className="flex flex-col gap-2">
          {items.map((status) => (
            <SortableItem key={status.id} status={status} onEdit={onEdit} />
          ))}
        </div>
      </SortableContext>
    </DndContext>
  )
}
