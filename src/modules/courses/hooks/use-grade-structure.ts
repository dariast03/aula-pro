import { useQuery } from "@tanstack/react-query"

import { listGradeStructure } from "../lib/api"
import { coursesKeys } from "../lib/query-keys"

export function useGradeStructure(moduleId: number) {
  return useQuery({
    queryKey: coursesKeys.gradeStructure(moduleId),
    queryFn: () => listGradeStructure(moduleId),
    enabled: Number.isFinite(moduleId),
  })
}
