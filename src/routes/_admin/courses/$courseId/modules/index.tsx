import { createFileRoute } from "@tanstack/react-router"

import { CourseModulesPage } from "@/modules/courses/pages"

export const Route = createFileRoute("/_admin/courses/$courseId/modules/")({
  component: CourseModulesPage,
  ssr: false,
})
