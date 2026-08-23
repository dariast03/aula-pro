import { FolderOpenIcon } from "lucide-react"

import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { AppShell } from "@/modules/shared"

export function CoursesPage() {
  return (
    <AppShell>
      <div className="flex flex-1 items-center justify-center p-6">
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <FolderOpenIcon />
            </EmptyMedia>
            <EmptyTitle>Cursos</EmptyTitle>
            <EmptyDescription>
              Aquí podrás crear tus cursos por grupo y período, y matricular a tus estudiantes.
              Disponible muy pronto.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      </div>
    </AppShell>
  )
}
