# org-route-tree-structure: File-to-Route Mapping

## Priority: CRITICAL

## Explanation

TanStack Router generates the route tree from the file system. Understanding how files map to routes prevents structural mistakes and ensures the generated `routeTree.gen.ts` matches your intent.

## Bad Example: Mismatched Structure

```
routes/
  courses.tsx                  → /courses (leaf)
  courses.$courseId.tsx        → /courses/$courseId (leaf, no layout)
  courses.$courseId.index.tsx  → /courses/$courseId/ (leaf)
```

The parent `courses.tsx` is a leaf, so child routes have no layout wrapping them.

## Good Example: Correct Hierarchy

```
routes/
  index.tsx                    → /
  courses/
    index.tsx                  → /courses/
    $courseId/
      route.tsx                → /courses/$courseId (layout)
      index.tsx                → /courses/$courseId/
      attendance.tsx           → /courses/$courseId/attendance
      grades.tsx               → /courses/$courseId/grades
```

Generated route tree:

```tsx
// routeTree.gen.ts (auto-generated, do not edit)
rootRoute.addChildren([
  coursesRoute.addChildren([
    coursesIndexRoute,
    courseIdRoute.addChildren([
      courseIdIndexRoute,
      courseIdAttendanceRoute,
      courseIdGradesRoute,
    ]),
  ]),
])
```

## File → Route Mapping Rules

| File path | Route path |
|-----------|------------|
| `routes/index.tsx` | `/` |
| `routes/grades.tsx` | `/grades` |
| `routes/courses/index.tsx` | `/courses/` |
| `routes/courses/$courseId/route.tsx` | `/courses/$courseId` (layout) |
| `routes/courses/$courseId/attendance.tsx` | `/courses/$courseId/attendance` |

## Context

- The route tree is auto-generated in `routeTree.gen.ts`
- Never hand-edit `routeTree.gen.ts`
- Folder nesting = URL nesting
- `route.tsx` in a folder = layout parent for that folder's children
- Dynamic segments (`$param`) work the same in folders as in flat files
