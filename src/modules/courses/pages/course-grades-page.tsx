import { useParams } from "@tanstack/react-router"
import { ChartColumnIcon } from "lucide-react"

import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"

export function CourseGradesPage() {
  const { courseId } = useParams({ from: "/courses/$courseId" })
  void courseId

  return (
    <div className="flex flex-1 items-center justify-center py-16">
      <Empty>
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <ChartColumnIcon />
          </EmptyMedia>
          <EmptyTitle>Calificaciones</EmptyTitle>
          <EmptyDescription>
            La gestión de notas todavía no está configurada. Estará disponible próximamente.
          </EmptyDescription>
        </EmptyHeader>
        <EmptyContent />
      </Empty>
    </div>
  )
}
