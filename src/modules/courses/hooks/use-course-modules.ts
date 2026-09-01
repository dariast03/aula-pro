import { useQuery } from "@tanstack/react-query"

import { listModules } from "../lib/api"
import { coursesKeys } from "../lib/query-keys"

export function useCourseModules(courseId: number) {
  return useQuery({
    queryKey: coursesKeys.modules(courseId),
    queryFn: () => listModules(courseId),
    enabled: Number.isInteger(courseId) && courseId > 0,
  })
}
