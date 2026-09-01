import { createFileRoute } from "@tanstack/react-router"

import { CourseGradesPage } from "@/modules/courses/pages"

export const Route = createFileRoute("/_admin/courses/$courseId/grades")({
  component: CourseGradesPage,
  ssr: false,
})
