import { useQuery } from "@tanstack/react-query"

import { getCourse } from "../lib/api"
import { coursesKeys } from "../lib/query-keys"

export function useCourse(id: number) {
  return useQuery({
    queryKey: coursesKeys.course(id),
    queryFn: () => getCourse(id),
    enabled: Number.isInteger(id),
  })
}
