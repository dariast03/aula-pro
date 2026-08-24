import { useMutation, useQueryClient } from "@tanstack/react-query"

import { createCourse } from "../lib/api"
import { coursesKeys } from "../lib/query-keys"
import type { CourseInput } from "../lib/types"

export function useCreateCourse() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: CourseInput) => createCourse(input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: coursesKeys.listAll })
    },
  })
}
