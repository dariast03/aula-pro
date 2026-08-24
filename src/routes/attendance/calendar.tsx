import { createFileRoute } from "@tanstack/react-router"

import { AttendanceCalendarPage } from "@/modules/attendance/pages"

export const Route = createFileRoute("/attendance/calendar")({
  component: AttendanceCalendarPage,
  ssr: false,
})
