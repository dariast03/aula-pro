import { useQuery } from "@tanstack/react-query"

import { listGradeSheet } from "../lib/api"
import { gradeKeys } from "../lib/query-keys"

export function useGradeSheet(moduleId: number) {
  return useQuery({
    queryKey: gradeKeys.sheet(moduleId),
    queryFn: () => listGradeSheet(moduleId),
    enabled: Number.isInteger(moduleId) && moduleId > 0,
  })
}
