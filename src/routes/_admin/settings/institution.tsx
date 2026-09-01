import { createFileRoute } from "@tanstack/react-router"

import { InstitutionSettingsPage } from "@/modules/settings/pages/institution-settings-page"

export const Route = createFileRoute("/_admin/settings/institution")({
  component: InstitutionSettingsPage,
  ssr: false,
})
