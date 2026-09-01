import { createFileRoute } from "@tanstack/react-router"

import { StudentsPage } from "@/modules/students/pages"

export const Route = createFileRoute("/_admin/students")({
  component: StudentsPage,
  ssr: false,
})
