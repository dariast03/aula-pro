import { UsersIcon } from "lucide-react"

import { AppShell } from "@/modules/shared"

import { StudentDialogs } from "../components/students/dialogs"
import { StudentsTable } from "../components/students/table"
import { StudentDialogProvider } from "../hooks/use-student-dialog"

export function StudentsPage() {
  return (
    <AppShell>
      <StudentDialogProvider>
        <div className="flex flex-1 flex-col gap-6 p-6">
          <div className="flex items-center gap-3">
            <UsersIcon className="size-8 text-primary" />
            <div>
              <h1 className="text-2xl font-bold">Estudiantes</h1>
              <p className="text-muted-foreground">
                Tu catálogo de estudiantes, listo para matricular en cualquier curso
              </p>
            </div>
          </div>

          <StudentsTable />
          <StudentDialogs />
        </div>
      </StudentDialogProvider>
    </AppShell>
  )
}
