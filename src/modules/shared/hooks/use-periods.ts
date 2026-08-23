import { useQuery } from "@tanstack/react-query"

import { listPeriods } from "../lib/api"
import { sharedKeys } from "../lib/query-keys"

export function usePeriods() {
  return useQuery({
    queryKey: sharedKeys.periods,
    queryFn: listPeriods,
  })
}
