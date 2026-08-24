import { useQuery } from "@tanstack/react-query"

import { listStudents } from "../lib/api"
import { studentsKeys } from "../lib/query-keys"

export function useStudents(options: {
  status: "active" | "archived" | "all"
  sex?: Array<"M" | "F">
}) {
  return useQuery({
    queryKey: studentsKeys.list(options.status, options.sex ?? []),
    queryFn: () => listStudents(options),
  })
}
