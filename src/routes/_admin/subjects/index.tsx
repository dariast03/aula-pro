import { createFileRoute } from "@tanstack/react-router"

import { SubjectsPage } from "@/modules/subjects/pages"

export const Route = createFileRoute("/_admin/subjects/")({
  component: SubjectsPage,
})
