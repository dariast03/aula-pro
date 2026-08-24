import { LayersIcon } from "lucide-react"

import { AppShell } from "@/modules/shared"

import { CategoryDialogs } from "../components/categories/dialogs"
import { CategoriesTable } from "../components/categories/table"
import { CategoryDialogProvider } from "../hooks/use-category-dialog"

export function SubjectsPage() {
  return (
    <AppShell>
      <CategoryDialogProvider>
        <div className="flex flex-1 flex-col gap-6 p-6">
          <div className="flex items-center gap-3">
            <LayersIcon className="size-8 text-primary" />
            <div>
              <h1 className="text-2xl font-bold">Áreas</h1>
              <p className="text-muted-foreground">Las asignaturas que dictas</p>
            </div>
          </div>

          <CategoriesTable />

          <CategoryDialogs parentCategoryId={null} />
        </div>
      </CategoryDialogProvider>
    </AppShell>
  )
}
