import { useMutation, useQueryClient } from "@tanstack/react-query"

import { createGradeCategory } from "../lib/api"
import { coursesKeys } from "../lib/query-keys"

export function useCreateGradeCategory(moduleId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: {
      parentCategoryId: number | null
      name: string
      maxScore: number
      aggregationMethod: "AVERAGE" | "SUM"
    }) =>
      createGradeCategory({
        moduleId,
        parentCategoryId: input.parentCategoryId,
        name: input.name,
        maxScore: input.maxScore,
        aggregationMethod: input.aggregationMethod,
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: coursesKeys.gradeStructure(moduleId) })
    },
  })
}
