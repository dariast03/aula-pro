import { useQuery } from "@tanstack/react-query"

import { listGradeStructure } from "../lib/api"
import { coursesKeys } from "../lib/query-keys"

export function useGradeStructure(courseId: number) {
  return useQuery({
    queryKey: coursesKeys.gradeStructure(courseId),
    queryFn: () => listGradeStructure(courseId),
    enabled: Number.isFinite(courseId),
  })
}
