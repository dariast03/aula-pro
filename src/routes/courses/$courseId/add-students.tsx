import { createFileRoute } from "@tanstack/react-router"

import { CourseAddStudentsPage } from "@/modules/courses/pages"

export const Route = createFileRoute("/courses/$courseId/add-students")({
  component: CourseAddStudentsPage,
  ssr: false,
})
