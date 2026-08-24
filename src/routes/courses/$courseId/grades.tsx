import { createFileRoute } from "@tanstack/react-router"

import { CourseGradesPage } from "@/modules/courses/pages"

export const Route = createFileRoute("/courses/$courseId/grades")({
  component: CourseGradesPage,
  ssr: false,
})
