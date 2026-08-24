import { createFileRoute } from "@tanstack/react-router"

import { CoursesIndexPage } from "@/modules/courses/pages"

export const Route = createFileRoute("/courses/")({
  component: CoursesIndexPage,
  ssr: false,
})
