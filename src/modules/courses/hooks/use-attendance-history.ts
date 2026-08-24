import { useQuery } from "@tanstack/react-query"

import { listAttendanceHistory } from "../lib/api"
import { coursesKeys } from "../lib/query-keys"

export function useAttendanceHistory(courseId: number) {
  return useQuery({
    queryKey: coursesKeys.attendanceHistory(courseId),
    queryFn: () => listAttendanceHistory(courseId),
    enabled: Number.isInteger(courseId),
  })
}
