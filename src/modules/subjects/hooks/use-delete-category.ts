import { useMutation, useQueryClient } from "@tanstack/react-query"

import { setCategoryDeleted } from "../lib/api"
import { subjectsKeys } from "../lib/query-keys"

export function useDeleteCategory() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, deleted }: { id: number; deleted: boolean }) =>
      setCategoryDeleted(id, deleted),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: subjectsKeys.categoriesAll })
    },
  })
}
