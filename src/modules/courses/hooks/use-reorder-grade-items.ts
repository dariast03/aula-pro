import { useMutation, useQueryClient } from "@tanstack/react-query"

import { reorderGradeItems } from "../lib/api"
import { coursesKeys } from "../lib/query-keys"

export function useReorderGradeItems(moduleId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: { gradeCategoryId: number; orderedIds: number[] }) =>
      reorderGradeItems(input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: coursesKeys.gradeStructure(moduleId) })
    },
  })
}
