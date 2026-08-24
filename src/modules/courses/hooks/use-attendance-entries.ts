import { useQuery } from "@tanstack/react-query"

import { listAttendanceEntries } from "../lib/api"
import { coursesKeys } from "../lib/query-keys"

export function useAttendanceEntries(courseId: number, date: string) {
  return useQuery({
    queryKey: coursesKeys.attendanceEntries(courseId, date),
    queryFn: () => listAttendanceEntries(courseId, date),
    enabled: Number.isInteger(courseId) && date.length > 0,
  })
}
