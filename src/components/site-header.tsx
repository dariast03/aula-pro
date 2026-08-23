import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { useWorkspaceContext, PeriodSelect } from "@/modules/shared"

const APP_NAME = "Aula Pro"

export function SiteHeader() {
  const workspace = useWorkspaceContext()

  return (
    <header className="flex h-(--header-height) shrink-0 items-center gap-2 border-b transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-(--header-height)">
      <div className="flex w-full items-center gap-1 px-4 lg:gap-2 lg:px-6">
        <SidebarTrigger className="-ml-1" />
        <Separator orientation="vertical" className="mx-2 h-4 data-vertical:self-auto" />
        <h1 className="truncate text-base font-medium">{workspace.data?.tenantName ?? APP_NAME}</h1>
        <div className="ms-auto flex items-center gap-2">
          <PeriodSelect />
        </div>
      </div>
    </header>
  )
}
