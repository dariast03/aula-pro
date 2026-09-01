import { createFileRoute } from "@tanstack/react-router"

import { ReportsGradesPage } from "@/modules/reports/pages"

export const Route = createFileRoute("/_admin/reports/grades")({
  component: ReportsGradesPage,
  ssr: false,
})
