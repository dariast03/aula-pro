import { useMutation, useQueryClient } from "@tanstack/react-query"

import { deleteAttendanceStatus } from "../lib/api"
import { coursesKeys } from "../lib/query-keys"

export function useDeleteAttendanceStatus() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => deleteAttendanceStatus(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: coursesKeys.attendanceStatuses })
    },
  })
}
