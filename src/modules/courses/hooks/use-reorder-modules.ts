import { useMutation, useQueryClient } from "@tanstack/react-query"

import { reorderModules } from "../lib/api"
import { coursesKeys } from "../lib/query-keys"

export function useReorderModules(courseId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (orderedIds: number[]) => reorderModules(courseId, orderedIds),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: coursesKeys.modules(courseId) })
    },
  })
}
