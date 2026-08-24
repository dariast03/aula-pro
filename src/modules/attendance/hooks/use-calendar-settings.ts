import { useQuery } from "@tanstack/react-query"

import { getCalendarSettings } from "../lib/api"
import { attendanceKeys } from "../lib/query-keys"

export function useCalendarSettings() {
  return useQuery({
    queryKey: attendanceKeys.settings,
    queryFn: getCalendarSettings,
    staleTime: Infinity,
  })
}
