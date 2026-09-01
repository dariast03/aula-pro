import { Link } from "@tanstack/react-router"
import { GraduationCapIcon } from "lucide-react"
import * as React from "react"

import {
  NavMain,
  NavUser,
  SidebarSupportCard,
  sidebarItems,
  navSecondaryItems,
} from "@/modules/shared/layouts"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"
import { useWorkspaceContext } from "@/modules/shared"

const APP_NAME = "Aula Pro"

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const workspace = useWorkspaceContext()

  return (
    <Sidebar collapsible="offcanvas" {...props}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              className="data-[slot=sidebar-menu-button]:p-1.5!"
              render={<Link to="/" />}
              tooltip={APP_NAME}
            >
              <GraduationCapIcon className="size-5!" />
              <span className="truncate text-base font-semibold">{APP_NAME}</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <NavMain items={sidebarItems} />
        <SidebarGroup className="mt-auto">
          <SidebarGroupContent>
            <SidebarMenu>
              {navSecondaryItems.map((item) => {
                const Icon = item.icon
                return (
                  <SidebarMenuItem key={item.id}>
                    <SidebarMenuButton tooltip={item.title} render={<Link to={item.url} />}>
                      {Icon && <Icon />}
                      <span>{item.title}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                )
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter>
        <SidebarSupportCard />
        <NavUser
          user={{
            name: workspace.data?.userName ?? "Docente",
            email: workspace.data?.userEmail ?? "",
            avatar: "",
          }}
        />
      </SidebarFooter>
    </Sidebar>
  )
}
