import { useQuery } from "@tanstack/react-query"

import { getCategory } from "../lib/api"
import { subjectsKeys } from "../lib/query-keys"

export function useCategory(id: number | null) {
  return useQuery({
    queryKey: [...subjectsKeys.categoriesAll, "detail", id] as const,
    queryFn: () => getCategory(id as number),
    enabled: id !== null,
  })
}
