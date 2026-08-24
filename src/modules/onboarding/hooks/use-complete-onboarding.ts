import { useMutation, useQueryClient } from "@tanstack/react-query"

import { useSessionStore } from "@/lib/stores/session"
import { sharedKeys } from "@/modules/shared/lib/query-keys"

import { completeOnboarding } from "../lib/api"
import type { CompleteOnboardingInput } from "../lib/types"

export function useCompleteOnboarding() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: CompleteOnboardingInput) => completeOnboarding(input),
    onSuccess: (result) => {
      const session = useSessionStore.getState()
      session.setUser(result.userId)
      session.setTenantId(result.tenantId)
      if (result.firstPeriodId !== null) {
        session.setActivePeriodId(result.firstPeriodId)
      }
      void queryClient.invalidateQueries({ queryKey: sharedKeys.onboardingStatus })
    },
  })
}
