import { createFileRoute } from "@tanstack/react-router"

import { CourseAddStudentsPage } from "@/modules/courses/pages"

export const Route = createFileRoute("/_admin/courses/$courseId/add-students")({
  component: CourseAddStudentsPage,
  ssr: false,
})
