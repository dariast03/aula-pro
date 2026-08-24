import { useMutation, useQueryClient } from "@tanstack/react-query"

import { updateCategory } from "../lib/api"
import { subjectsKeys } from "../lib/query-keys"
import type { CategoryInput } from "../lib/types"

export function useUpdateCategory() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: CategoryInput & { id: number }) => updateCategory(input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: subjectsKeys.categoriesAll })
    },
  })
}
