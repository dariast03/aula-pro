import { createFileRoute } from "@tanstack/react-router"

import { AreaChildrenPage } from "@/modules/subjects/pages"

export const Route = createFileRoute("/_admin/subjects/$categoryId")({
  component: AreaChildrenPage,
})
