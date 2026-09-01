import { createFileRoute } from "@tanstack/react-router"
import { z } from "zod"

import { AttendanceCalendarPage } from "@/modules/attendance/pages"

const attendanceCalendarSearchSchema = z.object({
  courseId: z.coerce.number().optional(),
})

export const Route = createFileRoute("/_admin/attendance/calendar")({
  component: AttendanceCalendarPage,
  ssr: false,
  validateSearch: (search: Record<string, unknown>) => attendanceCalendarSearchSchema.parse(search),
})
