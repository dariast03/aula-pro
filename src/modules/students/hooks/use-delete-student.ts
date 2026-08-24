import { useMutation, useQueryClient } from "@tanstack/react-query"

import { setStudentDeleted } from "../lib/api"
import { studentsKeys } from "../lib/query-keys"

export function useDeleteStudent() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, deleted }: { id: number; deleted: boolean }) =>
      setStudentDeleted(id, deleted),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: studentsKeys.listAll })
    },
  })
}
