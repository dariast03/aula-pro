# org-file-based-routing: Folder-Based Route Structure

## Priority: CRITICAL

## Explanation

Routes with children MUST use folders. A layout route lives inside its folder as `route.tsx`, never as a sibling file with dot-notation. Flat files are for leaf routes only (routes with no children).

## Bad Example: Dot-Notation Flat Files

```tsx
// routes/courses/$courseId.attendance.tsx   ← flat file with dot-notation
// routes/courses/$courseId.grades.tsx       ← flat file with dot-notation
// routes/courses/$courseId.students.tsx     ← flat file with dot-notation
// routes/courses/$courseId.tsx              ← layout as sibling of child files

// This is hard to read and manage. Which files are children of $courseId?
// You have to parse filenames to understand the hierarchy.
```

## Bad Example: Layout as Sibling

```tsx
// routes/courses/$courseId.tsx      ← layout route
// routes/courses/$courseId/         ← folder with children

// Naming conflict: $courseId.tsx and $courseId/ coexist at the same level.
// This is confusing and fragile.
```

## Good Example: Folder with route.tsx Layout

```
routes/
  courses/
    index.tsx                  → /courses/
    $courseId/
      route.tsx                → /courses/$courseId (layout, Outlet)
      index.tsx                → /courses/$courseId/
      attendance.tsx           → /courses/$courseId/attendance
      grades.tsx               → /courses/$courseId/grades
      students.tsx             → /courses/$courseId/students
```

Layout file (`courses/$courseId/route.tsx`):

```tsx
import { createFileRoute, Outlet } from "@tanstack/react-router"
import { CourseLayout } from "@/modules/courses/components/course-layout"

export const Route = createFileRoute("/courses/$courseId")({
  component: CourseLayoutRoute,
})

function CourseLayoutRoute() {
  return (
    <CourseLayout>
      <Outlet />
    </CourseLayout>
  )
}
```

Child file (`courses/$courseId/attendance.tsx`):

```tsx
import { createFileRoute } from "@tanstack/react-router"
import { CourseAttendancePage } from "@/modules/courses/pages"

export const Route = createFileRoute("/courses/$courseId/attendance")({
  component: CourseAttendancePage,
})
```

## Good Example: Flat Leaf Routes

Simple routes with no children stay as flat files:

```
routes/
  index.tsx                   → /
  settings/
    index.tsx                 → /settings
    attendance.tsx            → /settings/attendance
  grades.tsx                  → /grades (leaf, no children)
  students.tsx                → /students (leaf, no children)
```

## Decision Guide

| Route has children? | Pattern |
|---------------------|---------|
| Yes, has child routes | Folder + `route.tsx` for layout |
| No, leaf route | Flat file (e.g., `grades.tsx`) |
| Is an index of a folder | `<folder>/index.tsx` |

## Context

- This project uses TanStack Router file-based routing
- `route.tsx` inside a folder acts as the layout/parent route for that folder
- Child routes are siblings inside the same folder
- The generated route tree maps folder structure to URL hierarchy
- Never use dot-notation for organizing child routes (e.g., `$courseId.attendance.tsx`)
