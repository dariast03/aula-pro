import { createFileRoute } from "@tanstack/react-router"

import { CourseOverviewPage } from "@/modules/courses/pages"

export const Route = createFileRoute("/_admin/courses/$courseId/")({
  component: CourseOverviewPage,
  ssr: false,
})
