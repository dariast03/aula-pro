import {
  BarChart3Icon,
  Building2Icon,
  ClipboardCheckIcon,
  DatabaseZapIcon,
  FileSpreadsheetIcon,
  FolderIcon,
  GraduationCapIcon,
  LayersIcon,
  LayoutDashboardIcon,
  type LucideIcon,
  Settings2Icon,
  UsersIcon,
} from "lucide-react"

export type NavBadge = "new" | "soon"

export type AppPath = string

export interface NavSubItem {
  id: string
  title: string
  url: AppPath
  icon?: LucideIcon
  badge?: NavBadge
  disabled?: boolean
  newTab?: boolean
  subItems?: NavSubItem[]
}

interface NavItemBase {
  id: string
  title: string
  icon?: LucideIcon
  badge?: NavBadge
  disabled?: boolean
  newTab?: boolean
}

export interface NavMainLinkItem extends NavItemBase {
  url: AppPath
  subItems?: never
}

export interface NavMainParentItem extends NavItemBase {
  subItems: NavSubItem[]
}

export type NavMainItem = NavMainLinkItem | NavMainParentItem

export interface NavGroup {
  id: number
  label?: string
  items: NavMainItem[]
}

export const sidebarItems: NavGroup[] = [
  {
    id: 1,
    items: [
      {
        id: "panel",
        title: "Panel",
        url: "/",
        icon: LayoutDashboardIcon,
      },
    ],
  },
  {
    id: 2,
    label: "General",
    items: [
      {
        id: "areas",
        title: "Áreas",
        url: "/subjects",
        icon: LayersIcon,
      },
      {
        id: "estudiantes",
        title: "Estudiantes",
        url: "/students",
        icon: UsersIcon,
      },
    ],
  },
  {
    id: 3,
    label: "Aula",
    items: [
      {
        id: "cursos",
        title: "Cursos",
        url: "/courses",
        icon: FolderIcon,
      },
      {
        id: "reportes",
        title: "Reportes",
        icon: BarChart3Icon,
        subItems: [
          {
            id: "reportes-calificaciones",
            title: "Calificaciones",
            url: "/reports/grades",
          },
          {
            id: "reportes-asistencia",
            title: "Asistencia",
            url: "/reports/attendance",
          },
        ],
      },
      {
        id: "calificaciones",
        title: "Calificaciones",
        url: "/grades",
        icon: GraduationCapIcon,
      },
      {
        id: "asistencia",
        title: "Asistencia",
        icon: ClipboardCheckIcon,
        subItems: [
          {
            id: "asistencia-calendario",
            title: "Calendario",
            url: "/attendance/calendar",
          },
          {
            id: "asistencia-ajustes",
            title: "Ajustes",
            url: "/attendance/settings",
          },
        ],
      },
    ],
  },
  {
    id: 4,
    label: "Ajustes",
    items: [
      {
        id: "ajustes",
        title: "Ajustes",
        icon: Settings2Icon,
        subItems: [
          {
            id: "ajustes-general",
            title: "General",
            url: "/settings",
          },
          {
            id: "ajustes-institucion",
            title: "Institución",
            url: "/settings/institution",
            icon: Building2Icon,
          },
          {
            id: "ajustes-asistencia",
            title: "Asistencia",
            url: "/settings/attendance",
          },
        ],
      },
    ],
  },
]

export const navSecondaryItems = [
  {
    id: "db",
    title: "Base de datos",
    url: "/db",
    icon: DatabaseZapIcon,
  },
  {
    id: "hucre",
    title: "Hucre",
    url: "/hucre",
    icon: FileSpreadsheetIcon,
  },
]
