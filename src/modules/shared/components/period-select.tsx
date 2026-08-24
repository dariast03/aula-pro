import { useEffect, useMemo } from "react"

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { useSessionStore } from "@/lib/stores/session"

import { usePeriods } from "../hooks/use-periods"
import { useWorkspaceContext } from "../hooks/use-workspace-context"

export function PeriodSelect() {
  const workspace = useWorkspaceContext()
  const periodsQuery = usePeriods()
  const setActivePeriodId = useSessionStore((state) => state.setActivePeriodId)

  const periods = useMemo(() => periodsQuery.data ?? [], [periodsQuery.data])
  const currentPeriodId = workspace.data?.periodId ?? null

  // Primera vez con períodos creados y ninguno elegido: toma el más reciente.
  useEffect(() => {
    if (periodsQuery.isPending || periods.length === 0) return
    if (!workspace.data || workspace.data.periodId !== null) return
    const latest = periods[periods.length - 1]
    if (latest) setActivePeriodId(latest.id)
  }, [periods, periodsQuery.isPending, workspace.data, setActivePeriodId])

  if (!workspace.data || periods.length === 0) return null

  return (
    <Select
      value={currentPeriodId === null ? undefined : String(currentPeriodId)}
      onValueChange={(value) => {
        const periodId = Number(value)
        if (Number.isInteger(periodId)) setActivePeriodId(periodId)
      }}
      disabled={periodsQuery.isPending}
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
