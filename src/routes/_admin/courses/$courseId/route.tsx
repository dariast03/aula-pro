import { createFileRoute } from "@tanstack/react-router"
import { Outlet } from "@tanstack/react-router"

import { CourseLayout } from "@/modules/courses/components/course-layout"

export const Route = createFileRoute("/_admin/courses/$courseId")({
  component: CourseLayoutRoute,
  ssr: false,
})

function CourseLayoutRoute() {
  return (
    <CourseLayout>
      <Outlet />
    </CourseLayout>
  )
}
