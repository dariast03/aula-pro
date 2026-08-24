import { useMutation, useQueryClient } from "@tanstack/react-query"

import { saveCalendarSettings } from "../lib/api"
import { attendanceKeys } from "../lib/query-keys"
import type { CalendarSettings } from "../lib/types"

export function useSaveCalendarSettings() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (settings: CalendarSettings) => saveCalendarSettings(settings),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: attendanceKeys.settings })
    },
  })
}
