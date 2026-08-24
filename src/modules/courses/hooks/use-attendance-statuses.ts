import { useQuery } from "@tanstack/react-query"

import { listAttendanceStatuses } from "../lib/api"
import { coursesKeys } from "../lib/query-keys"

export function useAttendanceStatuses() {
  return useQuery({
    queryKey: coursesKeys.attendanceStatuses,
    queryFn: listAttendanceStatuses,
    staleTime: Infinity,
  })
}
