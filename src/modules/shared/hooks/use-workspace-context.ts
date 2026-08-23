import { useQuery } from "@tanstack/react-query"

import { fetchWorkspaceContext } from "../lib/api"
import { sharedKeys } from "../lib/query-keys"

export function useWorkspaceContext() {
  return useQuery({
    queryKey: sharedKeys.workspace,
    queryFn: fetchWorkspaceContext,
    retry: false,
  })
}
