import { useMutation, useQueryClient } from "@tanstack/react-query"

import { createStudent } from "../lib/api"
import { studentsKeys } from "../lib/query-keys"
import type { StudentInput } from "../lib/types"

export function useCreateStudent() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: StudentInput) => createStudent(input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: studentsKeys.listAll })
    },
  })
}
