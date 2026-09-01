import { useMutation, useQueryClient } from "@tanstack/react-query"

import { createCourseModule } from "../lib/api"
import { coursesKeys } from "../lib/query-keys"

export function useCreateCourseModule(courseId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (name: string) => createCourseModule({ courseId, name }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: coursesKeys.modules(courseId) })
    },
  })
}
