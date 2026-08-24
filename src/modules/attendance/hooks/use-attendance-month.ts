import { useQuery } from "@tanstack/react-query"

import { listAttendanceMonth } from "../lib/api"
import { attendanceKeys } from "../lib/query-keys"

export function useAttendanceMonth(courseId: number, fromIso: string, toIso: string) {
  return useQuery({
    queryKey: attendanceKeys.month(courseId, fromIso, toIso),
    queryFn: () => listAttendanceMonth(courseId, fromIso, toIso),
    enabled: Number.isInteger(courseId) && courseId > 0 && fromIso.length > 0 && toIso.length > 0,
  })
}
