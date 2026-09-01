import { useMutation, useQueryClient } from "@tanstack/react-query"

import { saveGradeSheet } from "../lib/api"
import { gradeKeys } from "../lib/query-keys"

interface SaveGradeSheetInput {
  moduleId: number
  upserts: Array<{ enrollmentId: number; gradeItemId: number; score: number }>
  deletes: Array<{ enrollmentId: number; gradeItemId: number }>
}

export function useSaveGradeSheet() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: SaveGradeSheetInput) =>
      saveGradeSheet({ upserts: input.upserts, deletes: input.deletes }),
    onSuccess: (_data, variables) => {
      void queryClient.invalidateQueries({
        queryKey: gradeKeys.sheet(variables.moduleId),
      })
    },
  })
}
