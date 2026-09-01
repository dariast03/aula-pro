import { createFileRoute, Outlet } from "@tanstack/react-router"

import { AppShell } from "@/modules/shared"

export const Route = createFileRoute("/_admin")({
  component: AdminLayout,
})

function AdminLayout() {
  return (
    <AppShell>
      <Outlet />
    </AppShell>
  )
}
