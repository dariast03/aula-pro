import { useMutation, useQueryClient } from "@tanstack/react-query"

import { reorderAttendanceStatuses } from "../lib/api"
import { coursesKeys } from "../lib/query-keys"

export function useReorderAttendanceStatuses() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (orderedIds: number[]) => reorderAttendanceStatuses(orderedIds),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: coursesKeys.attendanceStatuses })
    },
  })
}
