import { useMutation, useQueryClient } from "@tanstack/react-query"

import { deleteGradeCategory } from "../lib/api"
import { coursesKeys } from "../lib/query-keys"

export function useDeleteGradeCategory(moduleId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => deleteGradeCategory(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: coursesKeys.gradeStructure(moduleId) })
    },
  })
}
