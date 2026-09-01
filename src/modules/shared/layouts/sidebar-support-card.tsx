import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

export function SidebarSupportCard() {
  return (
    <Card className="overflow-hidden shadow-none group-data-[collapsible=icon]:hidden">
      <CardHeader className="min-w-0 px-4">
        <CardTitle className="truncate text-sm">Aula Pro</CardTitle>
        <CardDescription className="line-clamp-2">
          Sistema de gestión escolar para docentes.
        </CardDescription>
      </CardHeader>
    </Card>
  )
}
