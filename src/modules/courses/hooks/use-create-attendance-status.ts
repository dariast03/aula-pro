import { useMutation, useQueryClient } from "@tanstack/react-query"

import { createAttendanceStatus } from "../lib/api"
import { coursesKeys } from "../lib/query-keys"

export function useCreateAttendanceStatus() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: { name: string; shortName: string | null; color: string | null }) =>
      createAttendanceStatus(input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: coursesKeys.attendanceStatuses })
    },
  })
}
