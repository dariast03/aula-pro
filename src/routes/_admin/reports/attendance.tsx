import { createFileRoute } from "@tanstack/react-router"

import { ReportsAttendancePage } from "@/modules/reports/pages"

export const Route = createFileRoute("/_admin/reports/attendance")({
  component: ReportsAttendancePage,
  ssr: false,
})
