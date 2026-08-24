import { createFileRoute } from "@tanstack/react-router"

import { SettingsPage } from "@/modules/settings/pages"

export const Route = createFileRoute("/settings/")({
  component: SettingsPage,
  ssr: false,
})
