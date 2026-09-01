import { createFileRoute } from "@tanstack/react-router"

import { AttendanceSettingsPage } from "@/modules/settings/pages/attendance-settings-page"

export const Route = createFileRoute("/_admin/settings/attendance")({
  component: AttendanceSettingsPage,
  ssr: false,
})
