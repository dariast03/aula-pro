import { useParams } from "@tanstack/react-router"
import { FileTextIcon } from "lucide-react"

import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"

export function CourseReportsPage() {
  const { courseId } = useParams({ from: "/_admin/courses/$courseId" })
  void courseId

  return (
    <div className="flex flex-1 items-center justify-center py-16">
      <Empty>
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <FileTextIcon />
          </EmptyMedia>
          <EmptyTitle>Reportes</EmptyTitle>
          <EmptyDescription>
            Los reportes del curso estarán disponibles próximamente.
          </EmptyDescription>
        </EmptyHeader>
        <EmptyContent />
      </Empty>
    </div>
  )
}
