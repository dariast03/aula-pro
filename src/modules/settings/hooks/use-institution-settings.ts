import { useQuery } from "@tanstack/react-query"

import { fetchInstitutionSettings } from "../lib/api"
import { settingsKeys } from "../lib/query-keys"

export function useInstitutionSettings() {
  return useQuery({
    queryKey: settingsKeys.institution,
    queryFn: fetchInstitutionSettings,
    staleTime: Infinity,
  })
}
