import { Link } from "@tanstack/react-router"
import {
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
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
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
        { title: "Cursos", url: "/courses", icon: <FolderIcon /> },
      ],
    },
    {
      label: "Aula",
      items: [
        { title: "Estudiantes", url: "/students", icon: <UsersIcon /> },
        { title: "Calificaciones", url: "/grades", icon: <GraduationCapIcon /> },
      ],
    },
  ]

  const navSecondary = [
    {
      title: "Configuración",
      url: "/settings",
      icon: <Settings2Icon />,
    },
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
