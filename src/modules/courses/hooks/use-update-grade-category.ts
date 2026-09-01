import { useMutation, useQueryClient } from "@tanstack/react-query"

import { updateGradeCategory } from "../lib/api"
import { coursesKeys } from "../lib/query-keys"

export function useUpdateGradeCategory(moduleId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: {
      id: number
      name: string
      maxScore: number
      aggregationMethod: "AVERAGE" | "SUM"
    }) =>
      updateGradeCategory(input.id, {
        name: input.name,
        maxScore: input.maxScore,
        aggregationMethod: input.aggregationMethod,
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: coursesKeys.gradeStructure(moduleId) })
    },
  })
}
