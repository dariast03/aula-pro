import { useQuery } from "@tanstack/react-query"

import { listCourses } from "../lib/api"
import { coursesKeys } from "../lib/query-keys"

export function useCourses(options: { status: "active" | "archived" | "all"; periodId: number }) {
  return useQuery({
    queryKey: coursesKeys.list(options.status, options.periodId),
    queryFn: () => listCourses(options),
    enabled: Number.isInteger(options.periodId),
  })
}
