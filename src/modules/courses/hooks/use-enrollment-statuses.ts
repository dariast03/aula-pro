import { useQuery } from "@tanstack/react-query"

import { listEnrollmentStatuses } from "../lib/api"
import { coursesKeys } from "../lib/query-keys"

export function useEnrollmentStatuses() {
  return useQuery({
    queryKey: coursesKeys.enrollmentStatuses,
    queryFn: listEnrollmentStatuses,
    staleTime: Infinity,
  })
}
