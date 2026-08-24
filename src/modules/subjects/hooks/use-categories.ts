import { useQuery } from "@tanstack/react-query"

import { listCategories } from "../lib/api"
import { subjectsKeys } from "../lib/query-keys"

export function useCategories(options: {
  status: "active" | "archived" | "all"
  parentId: number | null
}) {
  return useQuery({
    queryKey: subjectsKeys.categories(options.status, options.parentId),
    queryFn: () => listCategories(options),
  })
}
