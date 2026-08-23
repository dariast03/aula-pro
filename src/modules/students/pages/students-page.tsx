import { UsersIcon } from "lucide-react"

import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { AppShell } from "@/modules/shared"

export function StudentsPage() {
  return (
    <AppShell>
      <div className="flex flex-1 items-center justify-center p-6">
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <UsersIcon />
            </EmptyMedia>
            <EmptyTitle>Estudiantes</EmptyTitle>
            <EmptyDescription>
              Carga tu lista de estudiantes una vez y reutilízala en todos tus cursos e
              instituciones. Disponible muy pronto.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      </div>
    </AppShell>
  )
}
