import { useQuery } from "@tanstack/react-query"

import { listGradeSheet } from "../lib/api"
import { gradeKeys } from "../lib/query-keys"

export function useGradeSheet(courseId: number) {
  return useQuery({
    queryKey: gradeKeys.sheet(courseId),
    queryFn: () => listGradeSheet(courseId),
    enabled: Number.isInteger(courseId) && courseId > 0,
  })
}
