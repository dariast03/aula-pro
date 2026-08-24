# aula-pro

School management desktop app (Tauri v2). TanStack Start + React 19 + Vite, Tailwind v4, Drizzle ORM on local SQLite (libsql).

## Package manager

**[bun](https://bun.sh)** — never use `npm`/`npx`/`package-lock.json`.

```bash
bun install
bun run dev        # development (port 3000)
bun run typecheck  # tsc --noEmit
bun run lint       # oxlint
bun run format     # oxfmt
```

## Adding components

```bash
bunx shadcn@latest add button
```

This will place the ui components in the `components` directory.

## Using components

To use the components in your app, import them as follows:

```tsx
import { Button } from "@/components/ui/button"
```
