import { useMutation, useQueryClient } from "@tanstack/react-query"

import { addStudentsToCourse } from "../lib/api"
import { coursesKeys } from "../lib/query-keys"

export function useAddStudentsToCourse() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: { courseId: number; studentIds: number[]; enrollmentStatusId: number }) =>
      addStudentsToCourse(input.courseId, input.studentIds, input.enrollmentStatusId),
    onSuccess: (_data, variables) => {
      void queryClient.invalidateQueries({
        queryKey: coursesKeys.enrollments(variables.courseId),
      })
      void queryClient.invalidateQueries({
        queryKey: coursesKeys.availableStudents(variables.courseId),
      })
      void queryClient.invalidateQueries({ queryKey: coursesKeys.listAll })
      void queryClient.invalidateQueries({ queryKey: coursesKeys.all })
    },
  })
}
