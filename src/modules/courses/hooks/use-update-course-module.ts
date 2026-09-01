import { useMutation, useQueryClient } from "@tanstack/react-query"

import { updateCourseModule } from "../lib/api"
import { coursesKeys } from "../lib/query-keys"

export function useUpdateCourseModule(courseId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: { id: number; name: string }) => updateCourseModule(input.id, input.name),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: coursesKeys.modules(courseId) })
    },
  })
}
