import { createFileRoute } from "@tanstack/react-router"

import { CourseAttendancePage } from "@/modules/courses/pages"

export const Route = createFileRoute("/_admin/courses/$courseId/attendance")({
  component: CourseAttendancePage,
  ssr: false,
})
