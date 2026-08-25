import { useMutation } from "@tanstack/react-query"

import { runAttendanceExport } from "../lib/export/run-export"
import type { AttendanceExportRequest } from "../lib/export/types"

export function useExportAttendance() {
  return useMutation({
    mutationFn: (request: AttendanceExportRequest) => runAttendanceExport(request),
  })
}
