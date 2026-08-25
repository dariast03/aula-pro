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

import { useDeleteStudent } from "../../hooks/use-delete-student"
import { useStudentDialog } from "../../hooks/use-student-dialog"
import { formatStudentName } from "../../lib/name"
import type { StudentRow } from "../../lib/types"

export function StudentsRowActions({ row }: { row: StudentRow }) {
  const { openEdit } = useStudentDialog()
  const deleteMutation = useDeleteStudent()
  const archived = row.deletedAt !== null

  function handleToggleArchived() {
    deleteMutation.mutate(
      { id: row.id, deleted: !archived },
      {
        onSuccess: () => {
          toast.success(archived ? "Estudiante restaurado" : "Estudiante archivado")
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
            aria-label={`Acciones para ${formatStudentName(row)}`}
            disabled={deleteMutation.isPending}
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
