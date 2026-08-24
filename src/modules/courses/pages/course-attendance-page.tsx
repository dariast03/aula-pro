import { useParams } from "@tanstack/react-router"
import { useEffect, useMemo, useState } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { cn } from "@/lib/utils"
import { foregroundFor } from "@/modules/subjects/lib/color"

import { useAttendanceEntries } from "../hooks/use-attendance-entries"
import { useAttendanceHistory } from "../hooks/use-attendance-history"
import { useAttendanceStatuses } from "../hooks/use-attendance-statuses"
import { useSaveAttendance } from "../hooks/use-save-attendance"
import type { SaveAttendanceEntry } from "../lib/types"

function todayIso(): string {
  const now = new Date()
  const offset = now.getTimezoneOffset()
  return new Date(now.getTime() - offset * 60_000).toISOString().slice(0, 10)
}

function isoToDate(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number)
  return new Date(y, (m ?? 1) - 1, d ?? 1)
}

function dateToIso(date: Date): string {
  const offset = date.getTimezoneOffset()
  return new Date(date.getTime() - offset * 60_000).toISOString().slice(0, 10)
}

export function CourseAttendancePage() {
  const { courseId } = useParams({ from: "/courses/$courseId" })
  const courseIdNumber = Number(courseId)

  const [selectedDate, setSelectedDate] = useState<Date | undefined>(new Date())
  const isoDate = selectedDate ? dateToIso(selectedDate) : todayIso()

  const entriesQuery = useAttendanceEntries(courseIdNumber, isoDate)
  const historyQuery = useAttendanceHistory(courseIdNumber)
  const statusesQuery = useAttendanceStatuses()
  const saveMutation = useSaveAttendance()

  const statuses = statusesQuery.data ?? []
  const entries = entriesQuery.data ?? []

  const [marks, setMarks] = useState<Record<number, number | null>>({})

  useEffect(() => {
    if (!entriesQuery.data) return
    const next: Record<number, number | null> = {}
    for (const entry of entriesQuery.data) next[entry.enrollmentId] = entry.statusId
    setMarks(next)
  }, [entriesQuery.data, isoDate])

  const marked = useMemo(
    () => Object.values(marks).filter((value) => value !== null).length,
    [marks]
  )

  function toggleMark(enrollmentId: number, statusId: number) {
    setMarks((current) => {
      const currentStatus = current[enrollmentId]
      if (currentStatus === statusId) {
        return { ...current, [enrollmentId]: null }
      }
      return { ...current, [enrollmentId]: statusId }
    })
  }

  function markAll(statusId: number) {
    setMarks((current) => {
      const next = { ...current }
      for (const entry of entries) next[entry.enrollmentId] = statusId
      return next
    })
  }

  function clearAll() {
    setMarks((current) => {
      const next = { ...current }
      for (const entry of entries) next[entry.enrollmentId] = null
      return next
    })
  }

  async function handleSave() {
    const payload: SaveAttendanceEntry[] = entries
      .map((entry) => ({
        enrollmentId: entry.enrollmentId,
        attendanceStatusId: marks[entry.enrollmentId] ?? null,
      }))
      .filter((entry): entry is SaveAttendanceEntry => entry.attendanceStatusId !== null)

    if (payload.length === 0) {
      toast.error("Marca al menos un estudiante")
      return
    }
    try {
      await saveMutation.mutateAsync({ courseId: courseIdNumber, date: isoDate, entries: payload })
      toast.success(`Asistencia guardada (${payload.length} registros)`)
    } catch {
      toast.error("No se pudo guardar la asistencia")
    }
  }

  const historyDates = useMemo(() => {
    const dates = (historyQuery.data ?? []).map((g) => isoToDate(g.date))
    return dates
  }, [historyQuery.data])

  function formatDate(dateValue: string) {
    const [year, month, day] = dateValue.split("-").map(Number)
    return new Date(year, (month ?? 1) - 1, day ?? 1).toLocaleDateString("es", {
      weekday: "long",
      day: "numeric",
      month: "long",
    })
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
        <div className="flex justify-center lg:justify-start">
          <Calendar
            mode="single"
            selected={selectedDate}
            onSelect={setSelectedDate}
            className="w-full rounded-lg border"
            captionLayout="dropdown"
            modifiers={{
              hasAttendance: historyDates,
            }}
            modifiersClassNames={{
              hasAttendance:
                "relative after:absolute after:bottom-1 after:left-1/2 after:size-1 after:-translate-x-1/2 after:rounded-full after:bg-primary",
            }}
          />
        </div>

        <div className="flex min-w-0 flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-col gap-1">
              <p className="font-medium capitalize">{formatDate(isoDate)}</p>
              <p className="text-sm text-muted-foreground">
                {entries.length > 0
                  ? `${entries.length} estudiantes · ${marked} marcados`
                  : "Sin estudiantes matriculados"}
              </p>
            </div>

            {statuses.length > 0 && entries.length > 0 ? (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm text-muted-foreground">Marcar todos como:</span>
                <Select onValueChange={(value) => markAll(Number(value))}>
                  <SelectTrigger size="sm" className="w-36">
                    <SelectValue placeholder="Elegir">
                      {(value: string | null) =>
                        statuses.find((s) => String(s.id) === value)?.name ?? "Elegir"
                      }
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={null}>Seleccionar</SelectItem>

                    {statuses.map((status) => (
                      <SelectItem key={status.id} value={String(status.id)}>
                        {status.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            ) : null}
          </div>

          {entriesQuery.isPending ? (
            <div className="flex flex-col gap-2">
              {[0, 1, 2, 3].map((index) => (
                <Skeleton key={index} className="h-14 rounded-md" />
              ))}
            </div>
          ) : entries.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted-foreground">
              Matricula estudiantes para tomar asistencia.
            </p>
          ) : (
            <div className="overflow-hidden rounded-xl border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Estudiante</TableHead>
                    <TableHead className="text-right">Estado</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {entries.map((entry) => (
                    <TableRow key={entry.enrollmentId}>
                      <TableCell className="font-medium">{`${entry.lastName}, ${entry.firstName}`}</TableCell>
                      <TableCell>
                        <div className="flex flex-wrap justify-end gap-1.5">
                          {statuses.map((status) => {
                            const isSelected = marks[entry.enrollmentId] === status.id
                            const label = status.shortName ?? status.name
                            const bg = status.color
                            const fg = bg ? foregroundFor(bg) : undefined
                            return (
                              <Button
                                key={status.id}
                                size="icon"
                                variant={isSelected ? "default" : "outline"}
                                className={cn(
                                  "size-8 rounded-full p-0 text-xs font-medium",
                                  isSelected && "shadow-sm"
                                )}
                                style={
                                  bg
                                    ? isSelected
                                      ? { backgroundColor: bg, color: fg, borderColor: bg }
                                      : { borderColor: bg, color: bg }
                                    : undefined
                                }
                                onClick={() => toggleMark(entry.enrollmentId, status.id)}
                              >
                                {label}
                              </Button>
                            )
                          })}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}

          {entries.length > 0 ? (
            <div className="flex justify-end">
              <Button
                onClick={() => void handleSave()}
                disabled={saveMutation.isPending || marked === 0}
              >
                Guardar asistencia
              </Button>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  )
}
