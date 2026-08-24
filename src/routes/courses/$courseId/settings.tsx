import { createFileRoute } from "@tanstack/react-router"

import { CourseSettingsPage } from "@/modules/courses/pages"

export const Route = createFileRoute("/courses/$courseId/settings")({
  component: CourseSettingsPage,
  ssr: false,
})
