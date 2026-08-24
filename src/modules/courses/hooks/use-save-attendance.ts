import { useMutation, useQueryClient } from "@tanstack/react-query"

import { saveAttendance } from "../lib/api"
import { coursesKeys } from "../lib/query-keys"
import type { SaveAttendanceEntry } from "../lib/types"

export function useSaveAttendance() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: { courseId: number; date: string; entries: SaveAttendanceEntry[] }) =>
      saveAttendance(input.date, input.entries),
    onSuccess: (_data, variables) => {
      void queryClient.invalidateQueries({
        queryKey: coursesKeys.attendanceEntries(variables.courseId, variables.date),
      })
      void queryClient.invalidateQueries({
        queryKey: coursesKeys.attendanceHistory(variables.courseId),
      })
    },
  })
}
