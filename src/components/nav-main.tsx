import { Link, useRouterState } from "@tanstack/react-router"
import { ChevronRightIcon } from "lucide-react"

import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
} from "@/components/ui/sidebar"

export interface NavMainItem {
  title: string
  url?: string
  icon?: React.ReactNode
  /** Si tiene hijos, el item es un colapsable con sub-menú. */
  children?: NavMainItem[]
}

export function NavMain({ label, items }: { label?: string; items: NavMainItem[] }) {
  const pathname = useRouterState({ select: (state) => state.location.pathname })

  return (
    <SidebarGroup>
      <SidebarGroupContent className="flex flex-col gap-2">
        {label ? <SidebarGroupLabel>{label}</SidebarGroupLabel> : null}
        <SidebarMenu>
          {items.map((item) => {
            const children = item.children ?? []

            if (children.length === 0) {
              return (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton
                    tooltip={item.title}
                    isActive={item.url !== undefined && pathname === item.url}
                    render={<Link to={item.url ?? "/"} />}
                  >
                    {item.icon}
                    <span>{item.title}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              )
            }

            const active = children.some(
              (child) => child.url !== undefined && pathname === child.url
            )
            return (
              <Collapsible key={item.title} defaultOpen={active} className="group/collapsible">
                <SidebarMenuItem>
                  <CollapsibleTrigger
                    render={
                      <SidebarMenuButton tooltip={item.title} isActive={active}>
                        {item.icon}
                        <span>{item.title}</span>
                        <ChevronRightIcon className="ml-auto size-3.5 transition-transform group-data-[state=open]/collapsible:rotate-90" />
                      </SidebarMenuButton>
                    }
                  />
                  <CollapsibleContent>
                    <SidebarMenuSub>
                      {children.map((child) => (
                        <SidebarMenuSubItem key={child.title}>
                          <SidebarMenuSubButton
                            isActive={child.url !== undefined && pathname === child.url}
                            render={<Link to={child.url ?? "/"} />}
                          >
                            {child.icon}
                            <span>{child.title}</span>
                          </SidebarMenuSubButton>
                        </SidebarMenuSubItem>
                      ))}
                    </SidebarMenuSub>
                  </CollapsibleContent>
                </SidebarMenuItem>
              </Collapsible>
            )
          })}
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  )
}
