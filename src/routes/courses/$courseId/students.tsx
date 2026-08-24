import { createFileRoute } from "@tanstack/react-router"

import { CourseStudentsPage } from "@/modules/courses/pages"

export const Route = createFileRoute("/courses/$courseId/students")({
  component: CourseStudentsPage,
  ssr: false,
})
