import { useMutation, useQueryClient } from "@tanstack/react-query"

import { updateCourse } from "../lib/api"
import { coursesKeys } from "../lib/query-keys"

export function useUpdateCourse() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: Parameters<typeof updateCourse>[0]) => updateCourse(input),
    onSuccess: (_data, variables) => {
      void queryClient.invalidateQueries({ queryKey: coursesKeys.course(variables.id) })
      void queryClient.invalidateQueries({ queryKey: coursesKeys.listAll })
    },
  })
}
