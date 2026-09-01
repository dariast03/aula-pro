import { useMutation, useQueryClient } from "@tanstack/react-query"

import { createGradeItem } from "../lib/api"
import { coursesKeys } from "../lib/query-keys"

export function useCreateGradeItem(courseId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: { gradeCategoryId: number; name: string; maxScore: number }) =>
      createGradeItem({
        courseId,
        gradeCategoryId: input.gradeCategoryId,
        name: input.name,
        maxScore: input.maxScore,
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: coursesKeys.gradeStructure(courseId) })
    },
  })
}
