import { useMutation, useQueryClient } from "@tanstack/react-query"

import { deleteCourseModule } from "../lib/api"
import { coursesKeys } from "../lib/query-keys"

export function useDeleteCourseModule(courseId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => deleteCourseModule(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: coursesKeys.modules(courseId) })
    },
  })
}
