---
name: db-schema
description: Add or change Drizzle ORM tables in this app — SQLite via libsql. Covers editing src/lib/db/schema.ts, generating migrations with drizzle-kit into src/lib/db/drizzle, and how migrations run automatically at app startup. Use whenever the user asks to add a table, column, index, or relation, change a schema, or "make a migration" in this project. If the change is about querying data (not schema), you don't need this skill.
---

# DB Schema & Migrations

SQLite database, Drizzle ORM, driver is `tauri-plugin-libsql-api` via `drizzle-orm/sqlite-proxy`. Everything schema lives in ONE file: `src/lib/db/schema.ts`.

## Editing the schema

Add tables to `src/lib/db/schema.ts` with `sqliteTable`. Conventions:

- TS name camelCase, DB column names snake_case.
- Timestamps as `text` with a `CURRENT_TIMESTAMP` default (SQLite has no native date type in this setup).
- Booleans as `integer(..., { mode: "boolean" })`.
- Export the inferred row types for every table:

```ts
import { sql } from "drizzle-orm"
import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core"

export const todos = sqliteTable("todos", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  title: text("title").notNull(),
  completed: integer("completed", { mode: "boolean" }).notNull().default(false),
  createdAt: text("created_at").notNull().default(sql`(CURRENT_TIMESTAMP)`),
})

export type Todo = typeof todos.$inferSelect
export type NewTodo = typeof todos.$inferInsert
```

Relations (one-to-many, etc.) are declared with `relations()` in the same file using `drizzle-orm/sqlite-core` relational schemas if needed.

## Generating a migration

drizzle.config.ts: `dialect: "sqlite"`, `schema: "./src/lib/db/schema.ts"`, `out: "./src/lib/db/drizzle"`.

```sh
bunx drizzle-kit generate
```

This creates a timestamped folder `src/lib/db/drizzle/<timestamp>_<name>/` with `migration.sql` + `snapshot.json`. Commit both.

## How migrations run

Migrations are NOT run by hand. They are bundled at build time in `src/lib/db/index.ts`:

```ts
const migrations = import.meta.glob<string>("./drizzle/**/*.sql", { eager: true, query: "?raw", import: "default" })
```

and applied automatically on app startup by `migrate(database.path, migrations)` (via `tauri-plugin-libsql-api`) inside `attachLocal`/`attachSynced`. So: after `drizzle-kit generate`, the next app launch applies it — no manual SQL execution.

## Rules

- Never hand-write or hand-edit `migration.sql` / `snapshot.json` — always regenerate with `drizzle-kit`.
- Don't delete migration folders; the glob bundles every historical migration in order.
- After a schema change run `bun run typecheck` (the `$inferSelect`/`$inferInsert` types ripple into queries) and `bun run lint`.