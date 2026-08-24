import { useQuery } from "@tanstack/react-query"

import { listAvailableStudents } from "../lib/api"
import { coursesKeys } from "../lib/query-keys"

export function useAvailableStudents(courseId: number) {
  return useQuery({
    queryKey: coursesKeys.availableStudents(courseId),
    queryFn: () => listAvailableStudents(courseId),
    enabled: Number.isInteger(courseId),
  })
}
