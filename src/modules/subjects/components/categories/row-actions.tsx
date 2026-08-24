import { ArchiveIcon, ArchiveRestoreIcon, EllipsisVerticalIcon, PencilIcon } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { formatDbError } from "@/lib/db/errors"

import { useCategoryDialog } from "../../hooks/use-category-dialog"
import { useDeleteCategory } from "../../hooks/use-delete-category"
import type { CategoryRow } from "../../lib/types"

export function CategoriesRowActions({ row }: { row: CategoryRow }) {
  const { openEdit } = useCategoryDialog()
  const deleteMutation = useDeleteCategory()
  const archived = row.deletedAt !== null

  function handleToggleArchived() {
    deleteMutation.mutate(
      { id: row.id, deleted: !archived },
      {
        onSuccess: () => {
          toast.success(archived ? "Área restaurada" : "Área archivada")
        },
        onError: (error) => toast.error(formatDbError(error)),
      }
    )
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={`Acciones para ${row.name}`}
            disabled={deleteMutation.isPending}
            onClick={(event) => event.stopPropagation()}
          />
        }
      >
        <EllipsisVerticalIcon />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-40">
        <DropdownMenuItem onClick={() => openEdit(row)}>
          <PencilIcon />
          Editar
        </DropdownMenuItem>
        <DropdownMenuItem onClick={handleToggleArchived}>
          {archived ? <ArchiveRestoreIcon /> : <ArchiveIcon />}
          {archived ? "Restaurar" : "Archivar"}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
