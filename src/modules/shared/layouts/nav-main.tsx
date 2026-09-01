import { Link, useRouterState } from "@tanstack/react-router"
import { ChevronRightIcon } from "lucide-react"

import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  useSidebar,
} from "@/components/ui/sidebar"
import { cn } from "@/lib/utils"

import type {
  AppPath,
  NavBadge,
  NavGroup,
  NavMainItem,
  NavMainLinkItem,
  NavMainParentItem,
  NavSubItem,
} from "./sidebar-items"

interface NavMainProps {
  readonly items: readonly NavGroup[]
}

interface NavItemProps {
  readonly item: NavMainItem
  readonly isItemActive: (item: NavMainItem) => boolean
  readonly isSubItemActive: (url: AppPath) => boolean
  readonly isSubmenuOpen: (item: NavMainParentItem) => boolean
}

interface NavLinkItemProps {
  readonly item: NavMainLinkItem
  readonly isActive: boolean
  readonly showIconFallback: boolean
}

interface NavDropdownItemProps {
  readonly item: NavMainParentItem
  readonly isActive: boolean
  readonly isSubItemActive: (url: AppPath) => boolean
}

interface NavCollapsibleItemProps {
  readonly item: NavMainParentItem
  readonly isActive: boolean
  readonly defaultOpen: boolean
  readonly isSubItemActive: (url: AppPath) => boolean
}

function CollapsedIconFallback({ title }: { title: string }) {
  return (
    <span className="flex size-4 shrink-0 items-center justify-center rounded-xs text-[10px] font-medium outline">
      {title.slice(0, 1)}
    </span>
  )
}

function hasSubItems(item: NavMainItem): item is NavMainParentItem {
  return Boolean(item.subItems?.length)
}

export function NavMain({ items }: NavMainProps) {
  const path = useRouterState({ select: (state) => state.location.pathname })

  const isSubItemActive = (url: AppPath) => {
    return path === url
  }

  const hasActiveSubItem = (subItems: NavSubItem[]): boolean => {
    return subItems.some(
      (sub) => path === sub.url || (sub.subItems?.length ? hasActiveSubItem(sub.subItems) : false)
    )
  }

  const isItemActive = (item: NavMainItem) => {
    if (hasSubItems(item)) {
      return hasActiveSubItem(item.subItems)
    }
    return path === item.url
  }

  const isSubmenuOpen = (item: NavMainParentItem) => {
    return hasActiveSubItem(item.subItems)
  }

  return (
    <>
      {items.map((group) => (
        <SidebarGroup key={group.id}>
          {group.label && (
            <SidebarGroupLabel className="group-data-[collapsible=icon]:pointer-events-none">
              {group.label}
            </SidebarGroupLabel>
          )}
          <SidebarGroupContent>
            <SidebarMenu>
              {group.items.map((item) => (
                <NavItem
                  key={item.id}
                  item={item}
                  isItemActive={isItemActive}
                  isSubItemActive={isSubItemActive}
                  isSubmenuOpen={isSubmenuOpen}
                />
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      ))}
    </>
  )
}

function NavItem({ item, isItemActive, isSubItemActive, isSubmenuOpen }: NavItemProps) {
  const { state, isMobile } = useSidebar()
  const isCollapsedDesktop = state === "collapsed" && !isMobile

  if (!hasSubItems(item)) {
    return (
      <NavLinkItem
        item={item}
        isActive={isItemActive(item)}
        showIconFallback={isCollapsedDesktop}
      />
    )
  }

  if (isCollapsedDesktop) {
    return (
      <NavDropdownItem
        item={item}
        isActive={isItemActive(item)}
        isSubItemActive={isSubItemActive}
      />
    )
  }

  return (
    <NavCollapsibleItem
      item={item}
      isActive={isItemActive(item)}
      defaultOpen={isSubmenuOpen(item)}
      isSubItemActive={isSubItemActive}
    />
  )
}

function NavLinkItem({ item, isActive, showIconFallback }: NavLinkItemProps) {
  const Icon = item.icon

  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        render={
          <Link
            to={item.url}
            target={item.newTab ? "_blank" : undefined}
            rel={item.newTab ? "noreferrer" : undefined}
          />
        }
        aria-disabled={item.disabled}
        tooltip={item.title}
        isActive={isActive}
      >
        {Icon ? <Icon /> : showIconFallback ? <CollapsedIconFallback title={item.title} /> : null}
        <span>{item.title}</span>
      </SidebarMenuButton>
      <NavBadgeComponent badge={item.badge} />
    </SidebarMenuItem>
  )
}

function NavDropdownItem({ item, isActive, isSubItemActive }: NavDropdownItemProps) {
  const Icon = item.icon

  return (
    <SidebarMenuItem>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <SidebarMenuButton tooltip={item.title} isActive={isActive} disabled={item.disabled} />
          }
        >
          {Icon ? <Icon /> : <CollapsedIconFallback title={item.title} />}
          <span>{item.title}</span>
        </DropdownMenuTrigger>
        <DropdownMenuContent side="right" align="start" sideOffset={12} className="w-48">
          <DropdownMenuGroup>
            {item.subItems.map((subItem) => {
              const SubIcon = subItem.icon
              return (
                <DropdownMenuItem
                  key={subItem.id}
                  render={
                    <Link
                      to={subItem.url}
                      target={subItem.newTab ? "_blank" : undefined}
                      rel={subItem.newTab ? "noreferrer" : undefined}
                      aria-current={isSubItemActive(subItem.url) ? "page" : undefined}
                      className="flex items-center gap-2"
                    />
                  }
                  disabled={subItem.disabled}
                >
                  {SubIcon && <SubIcon />}
                  <span>{subItem.title}</span>
                </DropdownMenuItem>
              )
            })}
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    </SidebarMenuItem>
  )
}

function NavCollapsibleItem({
  item,
  isActive,
  defaultOpen,
  isSubItemActive,
}: NavCollapsibleItemProps) {
  const Icon = item.icon

  return (
    <Collapsible
      render={
        <li
          data-slot="sidebar-menu-item"
          data-sidebar="menu-item"
          className="group/menu-item relative"
        />
      }
      defaultOpen={defaultOpen}
      className="group/collapsible"
    >
      <CollapsibleTrigger
        render={
          <SidebarMenuButton tooltip={item.title} isActive={isActive} disabled={item.disabled} />
        }
      >
        {Icon && <Icon />}
        <span>{item.title}</span>
        <ChevronRightIcon className="ml-auto transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90" />
      </CollapsibleTrigger>
      <NavBadgeComponent badge={item.badge} />
      <CollapsibleContent>
        <SidebarMenuSub>
          {item.subItems.map((subItem) => (
            <NavSubItemContent
              key={subItem.id}
              subItem={subItem}
              isSubItemActive={isSubItemActive}
            />
          ))}
        </SidebarMenuSub>
      </CollapsibleContent>
    </Collapsible>
  )
}

function NavSubItemContent({
  subItem,
  isSubItemActive,
}: {
  subItem: NavSubItem
  isSubItemActive: (url: AppPath) => boolean
}) {
  const SubIcon = subItem.icon
  const hasChildren = Boolean(subItem.subItems?.length)

  if (hasChildren) {
    return (
      <SidebarMenuSubItem>
        <Collapsible
          render={
            <li
              data-slot="sidebar-menu-sub-item"
              data-sidebar="menu-sub-item"
              className="group/menu-sub-item relative"
            />
          }
          defaultOpen={subItem.subItems!.some((child) => isSubItemActive(child.url))}
          className="group/nested-collapsible"
        >
          <CollapsibleTrigger
            render={
              <SidebarMenuSubButton
                isActive={subItem.subItems!.some((child) => isSubItemActive(child.url))}
              />
            }
          >
            {SubIcon && <SubIcon />}
            <span>{subItem.title}</span>
            <ChevronRightIcon className="ml-auto transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90" />
          </CollapsibleTrigger>
          <CollapsibleContent>
            <SidebarMenuSub>
              {subItem.subItems!.map((child) => (
                <NavSubItemContent
                  key={child.id}
                  subItem={child}
                  isSubItemActive={isSubItemActive}
                />
              ))}
            </SidebarMenuSub>
          </CollapsibleContent>
        </Collapsible>
      </SidebarMenuSubItem>
    )
  }

  return (
    <SidebarMenuSubItem>
      <SidebarMenuSubButton
        render={
          <Link
            to={subItem.url}
            target={subItem.newTab ? "_blank" : undefined}
            rel={subItem.newTab ? "noreferrer" : undefined}
          />
        }
        aria-disabled={subItem.disabled}
        isActive={isSubItemActive(subItem.url)}
      >
        {SubIcon && <SubIcon />}
        <span>{subItem.title}</span>
      </SidebarMenuSubButton>
    </SidebarMenuSubItem>
  )
}

function NavBadgeComponent({ badge }: { badge?: NavBadge }) {
  if (!badge) return null

  return (
    <SidebarMenuBadge
      className={cn(
        "rounded-sm border capitalize",
        badge === "new" &&
          "border-green-600 text-green-600 peer-hover/menu-button:text-green-600 peer-data-active/menu-button:text-green-600",
        badge === "soon" && "border-muted-foreground text-muted-foreground"
      )}
    >
      {badge}
    </SidebarMenuBadge>
  )
}
