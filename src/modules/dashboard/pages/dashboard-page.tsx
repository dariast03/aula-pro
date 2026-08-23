import { Navigate } from "@tanstack/react-router"
import { DatabaseZapIcon } from "lucide-react"

import data from "@/app/dashboard/data.json"
import { ChartAreaInteractive } from "@/components/chart-area-interactive"
import { DataTable } from "@/components/data-table"
import { SectionCards } from "@/components/section-cards"
import { formatDbError } from "@/lib/db/errors"
import { AppShell, FullPageStatus, useOnboardingStatus } from "@/modules/shared"

export function DashboardPage() {
  const status = useOnboardingStatus()

  if (status.isPending) {
    return <FullPageStatus title="Abriendo tu aula…" busy />
  }

  if (status.isError) {
    return (
      <FullPageStatus
        icon={<DatabaseZapIcon className="size-8 text-muted-foreground" />}
        title="No se pudo abrir la base de datos"
        description={formatDbError(status.error)}
        actionLabel="Reintentar"
        onAction={() => void status.refetch()}
      />
    )
  }

  if (!status.data.onboarded) {
    return <Navigate to="/onboarding" replace />
  }

  return (
    <AppShell>
      <div className="@container/main flex flex-1 flex-col gap-2">
        <div className="flex flex-col gap-4 py-4 md:gap-6 md:py-6">
          <SectionCards />
          <div className="px-4 lg:px-6">
            <ChartAreaInteractive />
          </div>
          <div className="px-4 lg:px-6">
            <DataTable data={data} />
          </div>
        </div>
      </div>
    </AppShell>
  )
}
