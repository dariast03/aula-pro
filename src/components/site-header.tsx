import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { PeriodSelect } from "@/modules/shared"
import { SearchDialog, ThemeSwitcher } from "@/modules/shared/layouts"

export function SiteHeader() {
  return (
    <header className="flex h-12 shrink-0 items-center gap-2 border-b transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-12">
      <div className="flex w-full items-center gap-1 px-4 lg:gap-2 lg:px-6">
        <SidebarTrigger className="-ml-1" />
        <Separator orientation="vertical" className="mx-2 h-4 data-vertical:self-auto" />
        <SearchDialog />
        <div className="ms-auto flex items-center gap-2">
          <PeriodSelect />
          <ThemeSwitcher />
        </div>
      </div>
    </header>
  )
}
