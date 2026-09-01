import { createFileRoute } from "@tanstack/react-router"

import { ModuleDetailPage } from "@/modules/courses/pages"

export const Route = createFileRoute("/_admin/courses/$courseId/modules/$moduleId")({
  component: ModuleDetailPage,
  ssr: false,
})
