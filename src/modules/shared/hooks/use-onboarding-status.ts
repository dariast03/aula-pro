import { useQuery } from "@tanstack/react-query"

import { fetchOnboardingStatus } from "../lib/api"
import { sharedKeys } from "../lib/query-keys"

export function useOnboardingStatus() {
  return useQuery({
    queryKey: sharedKeys.onboardingStatus,
    queryFn: fetchOnboardingStatus,
    staleTime: Infinity,
    retry: false,
  })
}
