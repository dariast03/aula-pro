import { useMutation } from "@tanstack/react-query"

import { runGradeReportExport } from "../lib/run-export"
import type { GradeReportRequest } from "../lib/types"

export function useExportGradeReport() {
  return useMutation({
    mutationFn: (request: GradeReportRequest) => runGradeReportExport(request),
  })
}
