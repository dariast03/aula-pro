import { useQuery } from "@tanstack/react-query"

import { getDefaultEnrollmentStatusId } from "../lib/api"
import { coursesKeys } from "../lib/query-keys"

export function useDefaultEnrollmentStatus() {
  return useQuery({
    queryKey: coursesKeys.defaultEnrollmentStatus,
    queryFn: getDefaultEnrollmentStatusId,
    staleTime: Infinity,
  })
}
