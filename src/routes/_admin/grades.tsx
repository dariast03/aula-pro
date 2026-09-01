import { createFileRoute } from "@tanstack/react-router"

import { GradesPage } from "@/modules/grades/pages"

export const Route = createFileRoute("/_admin/grades")({
  component: GradesPage,
  ssr: false,
})
