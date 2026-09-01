import { useMutation, useQueryClient } from "@tanstack/react-query"

import { updateGradeItem } from "../lib/api"
import { coursesKeys } from "../lib/query-keys"

export function useUpdateGradeItem(moduleId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: { id: number; name: string; maxScore: number }) =>
      updateGradeItem(input.id, { name: input.name, maxScore: input.maxScore }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: coursesKeys.gradeStructure(moduleId) })
    },
  })
}
