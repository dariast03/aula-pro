import { useMutation, useQueryClient } from "@tanstack/react-query"

import { reorderGradeCategories } from "../lib/api"
import { coursesKeys } from "../lib/query-keys"

export function useReorderGradeCategories(courseId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: { parentCategoryId: number | null; orderedIds: number[] }) =>
      reorderGradeCategories({
        courseId,
        parentCategoryId: input.parentCategoryId,
        orderedIds: input.orderedIds,
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: coursesKeys.gradeStructure(courseId) })
    },
  })
}
