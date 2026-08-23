import { createFileRoute } from "@tanstack/react-router"

import { CoursesPage } from "@/modules/courses/pages"

export const Route = createFileRoute("/courses")({
  component: CoursesPage,
  ssr: false,
})
