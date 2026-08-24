# org-pathless-layouts: Pathless Layout Routes

## Priority: MEDIUM

## Explanation

Pathless layout routes (files/folders prefixed with `_`) provide shared UI (layouts, auth guards) without adding a URL segment. They wrap child routes in a layout without affecting the URL path.

## Bad Example: Adding Unnecessary URL Segments

```
routes/
  _authenticated/
    route.tsx                → /_authenticated (URL segment added!)
    dashboard.tsx            → /_authenticated/dashboard
    settings.tsx             → /_authenticated/settings
```

Users see `/dashboard`, not `/_authenticated/dashboard`.

## Good Example: Pathless Layout

```
routes/
  _authenticated.tsx         → (pathless layout, no URL segment)
  _authenticated/
    dashboard.tsx            → /dashboard
    settings.tsx             → /settings
```

Layout file (`routes/_authenticated.tsx`):

```tsx
import { createFileRoute, Outlet, redirect } from "@tanstack/react-router"

export const Route = createFileRoute("/_authenticated")({
  beforeLoad: async ({ context }) => {
    if (!context.auth.isAuthenticated) {
      throw redirect({ to: "/login" })
    }
  },
})

function AuthenticatedLayout() {
  return <Outlet />
}
```

## Good Example: Pathless Layout Folder

For layouts with multiple children, use a folder:

```
routes/
  _dashboard/
    route.tsx                → pathless layout
    index.tsx                → /dashboard
    analytics.tsx            → /dashboard/analytics
    users.tsx                → /dashboard/users
```

## Context

- Prefix with `_` to make a route pathless (no URL segment)
- Use for auth guards, shared layouts, conditional rendering
- The layout wraps all children in the same folder
- Children's URLs are unaffected by the pathless parent
- Can be a single file (`_layout.tsx`) or a folder (`_layout/route.tsx`)
