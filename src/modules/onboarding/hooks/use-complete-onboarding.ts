import { useMutation, useQueryClient } from "@tanstack/react-query"

import { sharedKeys } from "@/modules/shared/lib/query-keys"

import { completeOnboarding } from "../lib/api"
import type { CompleteOnboardingInput } from "../lib/types"

export function useCompleteOnboarding() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: CompleteOnboardingInput) => completeOnboarding(input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: sharedKeys.onboardingStatus })
      void queryClient.invalidateQueries({ queryKey: sharedKeys.workspace })
    },
  })
}
