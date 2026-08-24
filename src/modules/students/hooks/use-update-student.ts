import { useMutation, useQueryClient } from "@tanstack/react-query"

import { updateStudent } from "../lib/api"
import { studentsKeys } from "../lib/query-keys"
import type { StudentInput } from "../lib/types"

export function useUpdateStudent() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: StudentInput & { id: number }) => updateStudent(input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: studentsKeys.listAll })
    },
  })
}
