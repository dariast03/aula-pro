import { useQuery } from "@tanstack/react-query"

import { useSessionStore } from "@/lib/stores/session"

import { fetchWorkspaceContext } from "../lib/api"
import { sharedKeys } from "../lib/query-keys"

export function useWorkspaceContext() {
  const activePeriodId = useSessionStore((state) => state.activePeriodId)

  return useQuery({
    queryKey: sharedKeys.workspace(activePeriodId),
    queryFn: () => fetchWorkspaceContext(activePeriodId),
    retry: false,
  })
}
