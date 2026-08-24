import { toast } from "sonner"

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { formatDbError } from "@/lib/db/errors"

import { useActivatePeriod } from "../hooks/use-activate-period"
import { usePeriods } from "../hooks/use-periods"
import { useWorkspaceContext } from "../hooks/use-workspace-context"

export function PeriodSelect() {
  const workspace = useWorkspaceContext()
  const periodsQuery = usePeriods()
  const activate = useActivatePeriod()

  if (!workspace.data) return null

  const periods = periodsQuery.data ?? []
  if (periods.length === 0) return null

  return (
    <Select
      value={workspace.data.periodId === null ? undefined : String(workspace.data.periodId)}
      onValueChange={(value) =>
        activate.mutate(Number(value), {
          onError: (error) => toast.error(formatDbError(error)),
        })
      }
      disabled={activate.isPending}
    >
      <SelectTrigger size="sm" className="w-44 border-none bg-muted/60 shadow-none">
        <SelectValue placeholder="Sin período">
          {(value: string | null) =>
            periods.find((period) => String(period.id) === value)?.name ?? "Sin período"
          }
        </SelectValue>
      </SelectTrigger>
      <SelectContent>
        {periods.map((period) => (
          <SelectItem key={period.id} value={String(period.id)}>
            {period.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
