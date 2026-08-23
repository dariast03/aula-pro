import { createFileRoute } from "@tanstack/react-router"

import { GradesPage } from "@/modules/grades/pages"

export const Route = createFileRoute("/grades")({
  component: GradesPage,
  ssr: false,
})
