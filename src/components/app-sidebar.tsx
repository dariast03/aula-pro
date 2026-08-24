import { Link } from "@tanstack/react-router"
import {
  ChevronRightIcon,
  ClipboardCheckIcon,
  DatabaseZapIcon,
  FileSpreadsheetIcon,
  FolderIcon,
  GraduationCapIcon,
  LayersIcon,
  LayoutDashboardIcon,
  Settings2Icon,
  UsersIcon,
} from "lucide-react"
import * as React from "react"

import { NavMain, type NavMainItem } from "@/components/nav-main"
import { NavSecondary } from "@/components/nav-secondary"
import { NavUser } from "@/components/nav-user"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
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
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
} from "@/components/ui/sidebar"
import { useWorkspaceContext } from "@/modules/shared"

const APP_NAME = "Aula Pro"

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const workspace = useWorkspaceContext()

  const navGroups: { label?: string; items: NavMainItem[] }[] = [
    {
      items: [{ title: "Panel", url: "/", icon: <LayoutDashboardIcon /> }],
    },
    {
      label: "General",
      items: [
        { title: "Áreas", url: "/subjects", icon: <LayersIcon /> },
        { title: "Estudiantes", url: "/students", icon: <UsersIcon /> },
      ],
    },
    {
      label: "Aula",
      items: [
        { title: "Cursos", url: "/courses", icon: <FolderIcon /> },
        { title: "Calificaciones", url: "/grades", icon: <GraduationCapIcon /> },
        {
          title: "Asistencia",
          icon: <ClipboardCheckIcon />,
          children: [
            { title: "Calendario", url: "/attendance/calendar" },
            { title: "Ajustes", url: "/attendance/settings" },
          ],
        },
      ],
    },
  ]

  const navSecondary = [
    {
      title: "Base de datos",
      url: "/db",
      icon: <DatabaseZapIcon />,
    },
    {
      title: "Hucre",
      url: "/hucre",
      icon: <FileSpreadsheetIcon />,
    },
  ]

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
        {navGroups.map((group) => (
          <NavMain key={group.label ?? "main"} label={group.label} items={group.items} />
        ))}
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              <Collapsible defaultOpen className="group/collapsible">
                <SidebarMenuItem>
                  <CollapsibleTrigger
                    render={
                      <SidebarMenuButton tooltip="Ajustes">
                        <Settings2Icon />
                        <span>Ajustes</span>
                        <ChevronRightIcon className="ml-auto size-3.5 transition-transform group-data-[state=open]/collapsible:rotate-90" />
                      </SidebarMenuButton>
                    }
                  />
                  <CollapsibleContent>
                    <SidebarMenuSub>
                      <SidebarMenuSubItem>
                        <SidebarMenuSubButton render={<Link to="/settings" />}>
                          <span>General</span>
                        </SidebarMenuSubButton>
                      </SidebarMenuSubItem>
                      <SidebarMenuSubItem>
                        <SidebarMenuSubButton render={<Link to="/settings/attendance" />}>
                          <ClipboardCheckIcon />
                          <span>Asistencia</span>
                        </SidebarMenuSubButton>
                      </SidebarMenuSubItem>
                    </SidebarMenuSub>
                  </CollapsibleContent>
                </SidebarMenuItem>
              </Collapsible>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
        <NavSecondary items={navSecondary} className="mt-auto" />
      </SidebarContent>
      <SidebarFooter>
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
