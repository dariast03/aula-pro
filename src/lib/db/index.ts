import { invoke } from "@tauri-apps/api/core"
import { drizzle, type SqliteRemoteDatabase } from "drizzle-orm/sqlite-proxy"
import {
  Database,
  createDrizzleProxy,
  getConfig,
  migrate,
  type MigrationFiles,
} from "tauri-plugin-libsql-api"

export type AppDatabase = SqliteRemoteDatabase

const migrations = import.meta.glob<string>("./drizzle/**/*.sql", {
  eager: true,
  query: "?raw",
  import: "default",
}) satisfies MigrationFiles

export const bundledMigrationCount = Object.keys(migrations).length

const LOCAL_DB_PATH = "sqlite:aula-pro.db"

export { getConfig }

interface OpenState {
  database: Database
  db: AppDatabase
}

let currentState: OpenState | null = null
let openPromise: Promise<AppDatabase> | null = null

async function closeDatabase(database: Database): Promise<void> {
  try {
    await database.close(database.path)
  } catch (err) {
    console.error("[db] error al cerrar conexión:", err)
  }
}

async function attachLocal(): Promise<AppDatabase> {
  const database = await Database.load(LOCAL_DB_PATH)
  await migrate(database.path, migrations)

  currentState = {
    database,
    db: drizzle(createDrizzleProxy(database.path)),
  }
  return currentState.db
}

export function getDb(): Promise<AppDatabase> {
  if (currentState) return Promise.resolve(currentState.db)

  openPromise ??= attachLocal().catch((err) => {
    openPromise = null
    throw err
  })

  return openPromise
}

export async function reopenDb(): Promise<AppDatabase> {
  if (currentState) {
    await closeDatabase(currentState.database)
    currentState = null
  }
  openPromise = null
  return getDb()
}

export interface DbTableStat {
  name: string
  rows: number
}

export interface DatabaseDiagnostics {
  open: boolean
  localPath: string | null
  bundledMigrations: number
  appliedMigrations: number | null
  tables: DbTableStat[]
  totalRows: number
  hasData: boolean
}

const DIAGNOSTICS_TABLES_SQL =
  "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name <> '__drizzle_migrations'"

export async function collectDatabaseDiagnostics(): Promise<DatabaseDiagnostics> {
  const base: DatabaseDiagnostics = {
    open: false,
    localPath: null,
    bundledMigrations: bundledMigrationCount,
    appliedMigrations: null,
    tables: [],
    totalRows: 0,
    hasData: false,
  }

  if (!currentState) return base

  const database = currentState.database
  const tables = await database.select<{ name: string }[]>(DIAGNOSTICS_TABLES_SQL)
  const stats: DbTableStat[] = []

  for (const { name } of tables) {
    try {
      const rows = await database.select<{ count: number }[]>(
        `SELECT COUNT(*) AS count FROM "${name}"`
      )
      stats.push({ name, rows: rows[0]?.count ?? 0 })
    } catch (err) {
      console.error(`[db] no se pudo contar "${name}":`, err)
      stats.push({ name, rows: -1 })
    }
  }

  let appliedMigrations: number | null = null
  try {
    const rows = await database.select<{ count: number }[]>(
      "SELECT COUNT(*) AS count FROM __drizzle_migrations"
    )
    appliedMigrations = rows[0]?.count ?? 0
  } catch (err) {
    console.error("[db] no se pudieron leer las migraciones aplicadas:", err)
  }

  const totalRows = stats.reduce((acc, table) => acc + Math.max(table.rows, 0), 0)

  return {
    open: true,
    localPath: database.path,
    bundledMigrations: bundledMigrationCount,
    appliedMigrations,
    tables: stats.sort((a, b) => a.name.localeCompare(b.name)),
    totalRows,
    hasData: totalRows > 0,
  }
}

export async function resetLocalDatabase(): Promise<AppDatabase> {
  if (currentState) {
    await closeDatabase(currentState.database)
    currentState = null
    openPromise = null
  }
  await invoke("backup_local_db").catch((err) =>
    console.error("[db] backup previo al reset falló:", err)
  )
  await invoke("remove_local_db_files")
  return attachLocal()
}
