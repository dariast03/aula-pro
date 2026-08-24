import { useMutation, useQueryClient } from "@tanstack/react-query"

import { createCategory } from "../lib/api"
import { subjectsKeys } from "../lib/query-keys"
import type { CategoryInput } from "../lib/types"

export function useCreateCategory() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: CategoryInput) => createCategory(input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: subjectsKeys.categoriesAll })
    },
  })
}
