import { createFileRoute } from "@tanstack/react-router"

import { CourseReportsPage } from "@/modules/courses/pages"

export const Route = createFileRoute("/_admin/courses/$courseId/reports")({
  component: CourseReportsPage,
  ssr: false,
})
