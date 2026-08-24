import { Link } from "@tanstack/react-router"
import type { ColumnDef } from "@tanstack/react-table"
import { ChevronRightIcon } from "lucide-react"

import type { DataGridFeatures } from "@/components/reui/data-grid/data-grid"
import { DataGridColumnHeader } from "@/components/reui/data-grid/data-grid-column-header"

import type { CategoryRow } from "../../lib/types"
import { CategoriesRowActions } from "./row-actions"

export interface CategoriesColumnsContext {}

export function getCategoriesColumns(
  _ctx: CategoriesColumnsContext
): ColumnDef<DataGridFeatures, CategoryRow>[] {
  return [
    {
      accessorKey: "name",
      id: "name",
      header: ({ column }) => <DataGridColumnHeader column={column} title="Área" />,
      cell: ({ row }) => (
        <Link
          to="/subjects/$categoryId"
          params={{ categoryId: String(row.original.id) }}
          className="group flex w-fit items-center gap-1 rounded-md font-medium text-foreground transition-colors hover:text-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        >
          <span className="group-hover:underline">{row.original.name}</span>
          <ChevronRightIcon className="size-3.5 text-muted-foreground transition-colors group-hover:text-primary" />
        </Link>
      ),
    },
    {
      id: "levels",
      header: () => <span className="text-muted-foreground">Niveles</span>,
      cell: ({ row }) => {
        const levels = row.original.levels
        if (levels.length === 0) {
          return <span className="text-muted-foreground">—</span>
        }
        return (
          <div className="flex flex-wrap items-center gap-x-1 gap-y-1">
            {levels.map((level, index) => (
              <span key={level.id} className="inline-flex items-center gap-1.5">
                {index > 0 ? <span className="mr-1 text-muted-foreground/50">,</span> : null}
                <span
                  aria-hidden="true"
                  className="inline-block size-2 shrink-0 rounded-full"
                  style={{ backgroundColor: level.color ?? "var(--muted-foreground)" }}
                />
                <span className="truncate">{level.name}</span>
              </span>
            ))}
          </div>
        )
      },
    },
    {
      id: "actions",
      header: () => null,
      cell: ({ row }) => <CategoriesRowActions row={row.original} />,
    },
  ]
}
