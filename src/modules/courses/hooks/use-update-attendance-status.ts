import { useMutation, useQueryClient } from "@tanstack/react-query"

import { updateAttendanceStatus } from "../lib/api"
import { coursesKeys } from "../lib/query-keys"

export function useUpdateAttendanceStatus() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: {
      id: number
      name: string
      shortName: string | null
      color: string | null
    }) =>
      updateAttendanceStatus(input.id, {
        name: input.name,
        shortName: input.shortName,
        color: input.color,
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: coursesKeys.attendanceStatuses })
    },
  })
}
