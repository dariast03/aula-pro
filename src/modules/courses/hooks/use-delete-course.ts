import { useMutation, useQueryClient } from "@tanstack/react-query"

import { setCourseDeleted } from "../lib/api"
import { coursesKeys } from "../lib/query-keys"

export function useDeleteCourse() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, deleted }: { id: number; deleted: boolean }) =>
      setCourseDeleted(id, deleted),
    onSuccess: (_data, variables) => {
      void queryClient.invalidateQueries({ queryKey: coursesKeys.course(variables.id) })
      void queryClient.invalidateQueries({ queryKey: coursesKeys.listAll })
    },
  })
}
