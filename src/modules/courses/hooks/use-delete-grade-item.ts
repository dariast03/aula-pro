import { useMutation, useQueryClient } from "@tanstack/react-query"

import { deleteGradeItem } from "../lib/api"
import { coursesKeys } from "../lib/query-keys"

export function useDeleteGradeItem(moduleId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => deleteGradeItem(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: coursesKeys.gradeStructure(moduleId) })
    },
  })
}
