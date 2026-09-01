import { createFileRoute } from "@tanstack/react-router"

import { SettingsPage } from "@/modules/settings/pages"

export const Route = createFileRoute("/_admin/settings/")({
  component: SettingsPage,
  ssr: false,
})
