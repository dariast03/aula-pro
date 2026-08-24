# org-index-routes: Index Routes Convention

## Priority: HIGH

## Explanation

Index routes render at the parent's exact path. They are the default view when navigating to a folder's URL. Every folder that should show content at its own URL needs an `index.tsx`.

## Bad Example: Missing Index Route

```
routes/
  courses/
    $courseId/
      route.tsx              → /courses/$courseId (layout)
      attendance.tsx         → /courses/$courseId/attendance
      grades.tsx             → /courses/$courseId/grades
```

Navigating to `/courses/$courseId` shows nothing — the layout has no child to render.

## Good Example: Index Route Present

```
routes/
  courses/
    index.tsx                → /courses/ (list of all courses)
    $courseId/
      route.tsx              → /courses/$courseId (layout)
      index.tsx              → /courses/$courseId/ (overview)
      attendance.tsx         → /courses/$courseId/attendance
      grades.tsx             → /courses/$courseId/grades
```

Index file (`courses/$courseId/index.tsx`):

```tsx
import { createFileRoute } from "@tanstack/react-router"
import { CourseOverviewPage } from "@/modules/courses/pages"

export const Route = createFileRoute("/courses/$courseId/")({
  component: CourseOverviewPage,
})
```

## Index Routes vs Layout Routes

| File | Role | URL |
|------|------|-----|
| `courses/$courseId/route.tsx` | Layout (wraps children via Outlet) | `/courses/$courseId` |
| `courses/$courseId/index.tsx` | Default child (renders at exact path) | `/courses/$courseId/` |

The layout renders the Outlet. The index route is what appears in that Outlet when the URL matches exactly.

## Context

- `index.tsx` = the default view for a folder's URL
- Layout (`route.tsx`) provides the shell; index provides the initial content
- Without an index, navigating to the folder URL renders nothing in the Outlet
- Every folder with a layout should typically have an index route
