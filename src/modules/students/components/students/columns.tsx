import type { ColumnDef } from "@tanstack/react-table"

import type { DataGridFeatures } from "@/components/reui/data-grid/data-grid"
import { DataGridColumnHeader } from "@/components/reui/data-grid/data-grid-column-header"

import type { StudentRow } from "../../lib/types"
import { StudentsRowActions } from "./row-actions"

export interface StudentsColumnsContext {}

function formatSex(sex: string | null) {
  if (sex === "M") return "Masculino"
  if (sex === "F") return "Femenino"
  return "—"
}

export function getStudentsColumns(
  _ctx: StudentsColumnsContext
): ColumnDef<DataGridFeatures, StudentRow>[] {
  return [
    {
      id: "student",
      accessorFn: (row) => `${row.lastName}, ${row.firstName}`,
      header: ({ column }) => <DataGridColumnHeader column={column} title="Estudiante" />,
      cell: ({ row }) => (
        <span className="font-medium">{`${row.original.lastName}, ${row.original.firstName}`}</span>
      ),
    },
    {
      accessorKey: "documentNumber",
      id: "documentNumber",
      header: ({ column }) => <DataGridColumnHeader column={column} title="CI" />,
      cell: ({ row }) => row.original.documentNumber ?? "—",
    },
    {
      accessorKey: "rude",
      id: "rude",
      header: ({ column }) => <DataGridColumnHeader column={column} title="Rude" />,
      cell: ({ row }) => row.original.rude ?? "—",
    },
    {
      accessorKey: "sex",
      id: "sex",
      header: () => <span className="text-muted-foreground">Sexo</span>,
      cell: ({ row }) => (
        <span className="text-muted-foreground">{formatSex(row.original.sex)}</span>
      ),
    },
    {
      id: "actions",
      header: () => null,
      cell: ({ row }) => <StudentsRowActions row={row.original} />,
    },
  ]
}
