import { useQuery } from "@tanstack/react-query"

import { listEnrollments } from "../lib/api"
import { coursesKeys } from "../lib/query-keys"

export function useEnrollments(courseId: number, options: { statuses?: string[] } = {}) {
  return useQuery({
    queryKey: [...coursesKeys.enrollments(courseId), { statuses: options.statuses ?? [] }] as const,
    queryFn: () => listEnrollments(courseId, options),
    enabled: Number.isInteger(courseId),
  })
}
