import { createFileRoute } from "@tanstack/react-router"
import { z } from "zod"

import { GradesPage } from "@/modules/grades/pages"

const gradesSearchSchema = z.object({
  courseId: z.coerce.number().optional(),
  moduleId: z.coerce.number().optional(),
})

export const Route = createFileRoute("/_admin/grades")({
  component: GradesPage,
  ssr: false,
  validateSearch: (search: Record<string, unknown>) => gradesSearchSchema.parse(search),
})
