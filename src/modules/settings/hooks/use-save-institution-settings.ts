import { useMutation, useQueryClient } from "@tanstack/react-query"

import { useSessionStore } from "@/lib/stores/session"
import { sharedKeys } from "@/modules/shared/lib/query-keys"

import { saveInstitutionSettings } from "../lib/api"
import { settingsKeys } from "../lib/query-keys"
import type { InstitutionSettingsInput } from "../lib/types"

export function useSaveInstitutionSettings() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: InstitutionSettingsInput) => saveInstitutionSettings(input),
    onSuccess: () => {
      const activePeriodId = useSessionStore.getState().activePeriodId
      void queryClient.invalidateQueries({ queryKey: settingsKeys.institution })
      void queryClient.invalidateQueries({ queryKey: sharedKeys.workspace(activePeriodId) })
    },
  })
}
