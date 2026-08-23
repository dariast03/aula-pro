import { useMutation, useQueryClient } from "@tanstack/react-query"

import { setActivePeriod } from "../lib/api"
import { sharedKeys } from "../lib/query-keys"

export function useActivatePeriod() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (periodId: number) => setActivePeriod(periodId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: sharedKeys.workspace })
    },
  })
}
