import { createFileRoute } from "@tanstack/react-router"

import { AttendanceSettingsPage } from "@/modules/attendance/pages"

export const Route = createFileRoute("/attendance/settings")({
  component: AttendanceSettingsPage,
  ssr: false,
})
