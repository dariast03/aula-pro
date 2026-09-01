import { createFileRoute } from "@tanstack/react-router"

import { CourseSettingsPage } from "@/modules/courses/pages"

export const Route = createFileRoute("/_admin/courses/$courseId/settings")({
  component: CourseSettingsPage,
  ssr: false,
})
