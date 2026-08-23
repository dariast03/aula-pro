import { invoke } from "@tauri-apps/api/core"
import { drizzle, type SqliteRemoteDatabase } from "drizzle-orm/sqlite-proxy"
import {
  Database,
  createDrizzleProxy,
  getConfig,
  migrate,
  type MigrationFiles,
} from "tauri-plugin-libsql-api"

import { clearTursoCredentials, getTursoCredentials, setTursoCredentials } from "@/lib/secrets"

export type AppDatabase = SqliteRemoteDatabase
export type DbMode = "local" | "synced"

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
  mode: DbMode
  remoteUrl: string | null
}

let currentState: OpenState | null = null
let openPromise: Promise<AppDatabase> | null = null
const changeListeners = new Set<() => void>()

function notifyChange(): void {
  for (const listener of changeListeners) listener()
}

export function subscribeDbChange(listener: () => void): () => void {
  changeListeners.add(listener)
  return () => changeListeners.delete(listener)
}

export function getDbMode(): DbMode {
  return currentState?.mode ?? "local"
}

export function getSyncUrl(): string | null {
  return currentState?.remoteUrl ?? null
}

async function closeDatabase(database: Database): Promise<void> {
  try {
    await database.close(database.path)
  } catch (err) {
    console.error("[db] error al cerrar conexión:", err)
  }
}

async function attachLocal(): Promise<AppDatabase> {
  const database = await Database.load(LOCAL_DB_PATH)
  await applyMigrationsWithRecovery(database)

  currentState = {
    database,
    db: drizzle(createDrizzleProxy(database.path)),
    mode: "local",
    remoteUrl: null,
  }
  notifyChange()
  return currentState.db
}

function bundledMigrationHashes(): string[] {
  return Object.keys(migrations).map((key) => {
    const segments = key.split("/")
    const folder = segments[segments.length - 2]
    return `${folder}.sql`
  })
}

const CORE_TABLE_NAMES = [
  "app_settings",
  "attendance_record",
  "attendance_status",
  "course",
  "course_category",
  "enrollment",
  "enrollment_status",
  "membership",
  "period",
  "student",
  "tenant",
  "tenant_profile",
  "todos",
  "user",
]

async function listUserTableNames(database: Database): Promise<Set<string>> {
  const rows = await database.select<{ name: string }[]>(EXPORT_TABLES_SQL)
  return new Set(rows.map((row) => row.name))
}

export async function hasAllCoreTables(database: Database): Promise<boolean> {
  const tables = await listUserTableNames(database)
  return CORE_TABLE_NAMES.every((name) => tables.has(name))
}

/**
 * Garantiza el esquema inspeccionando las tablas reales en lugar de confiar
 * en el journal de migraciones, que puede quedar inconsistente con el remoto
 * tras pushes parciales:
 *
 * - sin tablas → migra desde cero (limpiando un journal huérfano si existe)
 * - esquema incompleto o huérfano → derriba todo y reconstruye con migrate
 * - todas las tablas → solo asegura el journal, sin re-ejecutar DDL
 *
 * El local es la fuente de verdad: cualquier estado remoto converge.
 */
async function applyMigrationsWithRecovery(database: Database): Promise<void> {
  const tables = await listUserTableNames(database)

  if (tables.size === 0) {
    await dropOrphanJournal(database)
    await migrate(database.path, migrations)
    return
  }

  const missing = CORE_TABLE_NAMES.filter((name) => !tables.has(name))
  if (missing.length > 0) {
    console.warn(
      `[db] esquema remoto incompleto (faltan: ${missing.join(", ")}); reconstruyendo desde cero`
    )
    await rebuildSchemaFromScratch(database)
    return
  }

  await ensureMigrationJournal(database)
}

async function dropOrphanJournal(database: Database): Promise<void> {
  await database.execute("DELETE FROM __drizzle_migrations").catch(() => undefined)
}

async function ensureMigrationJournal(database: Database): Promise<void> {
  await database.execute(
    `CREATE TABLE IF NOT EXISTS __drizzle_migrations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      hash TEXT NOT NULL UNIQUE,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`
  )
  for (const hash of bundledMigrationHashes()) {
    await database.execute("INSERT OR IGNORE INTO __drizzle_migrations (hash) VALUES (?)", [hash])
  }
}

async function rebuildSchemaFromScratch(database: Database): Promise<void> {
  try {
    await database.execute("PRAGMA foreign_keys = OFF")
  } catch {
    // best-effort
  }

  try {
    for (const name of await listUserTableNames(database)) {
      await database.execute(`DROP TABLE IF EXISTS "${name}"`)
    }
    await database.execute("DROP TABLE IF EXISTS __drizzle_migrations")
  } finally {
    try {
      await database.execute("PRAGMA foreign_keys = ON")
    } catch {
      // best-effort
    }
  }

  await migrate(database.path, migrations)
}

/**
 * Abre el archivo en modo synced. El bootstrap (primer sync) DEBE ser lo
 * primero: libsql solo crea los metadatos de sincronización sobre un archivo
 * vacío; si escribimos antes y el bootstrap falla, el archivo queda
 * irrecuperable para el motor de sync ("db file exists but metadata file
 * does not").
 */
async function attachSynced(credentials: {
  syncUrl: string
  authToken: string
}): Promise<AppDatabase> {
  const database = await Database.load({
    path: LOCAL_DB_PATH,
    syncUrl: credentials.syncUrl,
    authToken: credentials.authToken,
  })

  try {
    await database.sync()
    await applyMigrationsWithRecovery(database)
  } catch (err) {
    await closeDatabase(database)
    throw err
  }

  currentState = {
    database,
    db: drizzle(createDrizzleProxy(database.path)),
    mode: "synced",
    remoteUrl: credentials.syncUrl,
  }
  notifyChange()
  return currentState.db
}

async function removeLocalDbFiles(): Promise<void> {
  await invoke("remove_local_db_files").catch((err) => {
    console.error("[db] no se pudieron eliminar los archivos locales:", err)
    throw err
  })
}

export function getDb(): Promise<AppDatabase> {
  if (currentState) return Promise.resolve(currentState.db)

  openPromise ??= (async () => {
    try {
      const credentials = await getTursoCredentials()
      if (!credentials) return await attachLocal()

      try {
        return await attachSynced(credentials)
      } catch (err) {
        console.error("[db] apertura sincronizada falló, continuando en modo local:", err)
        currentState = null
        await removeLocalDbFiles().catch(() => undefined)
        await clearTursoCredentials().catch((clearErr) =>
          console.error("[db] no se pudieron borrar las credenciales:", clearErr)
        )
        return await attachLocal()
      }
    } catch (err) {
      openPromise = null
      throw err
    }
  })()

  return openPromise
}

async function ensureOpenState(): Promise<OpenState> {
  await getDb()
  if (!currentState) throw new Error("la base de datos no está abierta")
  return currentState
}

export async function reopenDb(): Promise<AppDatabase> {
  await closeCurrent()
  return getDb()
}

async function closeCurrent(): Promise<void> {
  const previous = currentState
  currentState = null
  openPromise = null

  if (!previous) return
  await closeDatabase(previous.database)
}

interface TableSnapshot {
  name: string
  columns: string[]
  rows: Record<string, unknown>[]
}

const EXPORT_TABLES_SQL =
  "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name <> '__drizzle_migrations'"

const IMPORT_TABLE_ORDER = [
  "user",
  "tenant",
  "tenant_profile",
  "membership",
  "period",
  "course_category",
  "course",
  "student",
  "enrollment_status",
  "enrollment",
  "attendance_status",
  "attendance_record",
  "app_settings",
  "todos",
]

function orderSnapshotForImport(snapshot: TableSnapshot[]): TableSnapshot[] {
  const pending = new Map(snapshot.map((table) => [table.name, table]))
  const ordered: TableSnapshot[] = []

  for (const name of IMPORT_TABLE_ORDER) {
    const table = pending.get(name)
    if (table) {
      ordered.push(table)
      pending.delete(name)
    }
  }

  ordered.push(...pending.values())
  return ordered
}

function compareByRowId(left: Record<string, unknown>, right: Record<string, unknown>): number {
  if (typeof left.id === "number" && typeof right.id === "number") {
    return left.id - right.id
  }
  return 0
}

async function exportLocalData(database: Database): Promise<TableSnapshot[]> {
  const tables = await database.select<{ name: string }[]>(EXPORT_TABLES_SQL)
  const snapshot: TableSnapshot[] = []

  for (const { name } of tables) {
    const columns = (await database.select<{ name: string }[]>(`PRAGMA table_info("${name}")`)).map(
      (column) => column.name
    )

    const rows = await database.select<Record<string, unknown>[]>(`SELECT * FROM "${name}"`)
    if (rows.length > 0) snapshot.push({ name, columns, rows })
  }

  return snapshot
}

async function importSnapshot(database: Database, snapshot: TableSnapshot[]): Promise<number> {
  let importedRows = 0

  try {
    await database.execute("PRAGMA foreign_keys = OFF")
  } catch (err) {
    console.warn("[db] no se pudieron desactivar las FK para la importación:", err)
  }

  try {
    for (const { name, columns, rows } of orderSnapshotForImport(snapshot)) {
      const columnList = columns.map((column) => `"${column}"`).join(", ")
      const placeholders = columns.map((_, index) => `$${index + 1}`).join(", ")

      for (const row of [...rows].sort(compareByRowId)) {
        await database.execute(
          `INSERT OR IGNORE INTO "${name}" (${columnList}) VALUES (${placeholders})`,
          columns.map((column) => row[column])
        )
        importedRows += 1
      }
    }
  } finally {
    try {
      await database.execute("PRAGMA foreign_keys = ON")
    } catch (err) {
      console.warn("[db] no se pudieron reactivar las FK tras la importación:", err)
    }
  }

  return importedRows
}

/**
 * Restaura los datos exportados en una base local recién creada.
 */
async function restoreSnapshotIntoLocal(snapshot: TableSnapshot[]): Promise<void> {
  const state = await ensureOpenState()
  const restored = await importSnapshot(state.database, snapshot)
  console.info(`[db] ${restored} filas restauradas en el archivo local`)
  notifyChange()
}

export async function connectTurso(options: {
  syncUrl: string
  authToken: string
}): Promise<AppDatabase> {
  let snapshot: TableSnapshot[] = []
  try {
    const previous = await ensureOpenState()
    snapshot = await exportLocalData(previous.database)
  } catch (err) {
    console.error("[db] no se pudo exportar el estado local previo al bind:", err)
  }

  await closeCurrent()
  await invoke("backup_local_db").catch((err) =>
    console.error("[db] backup previo al bind falló:", err)
  )
  await invoke("remove_local_db_files")

  try {
    const db = await attachSynced(options)
    if (!currentState || !(await hasAllCoreTables(currentState.database))) {
      throw new Error("el esquema no está disponible en la réplica tras vincular")
    }
    const importedRows = await importSnapshot(currentState.database, snapshot)
    console.info(`[db] bind con Turso: ${importedRows} filas locales reinsertadas`)

    try {
      await currentState?.database.sync()
    } catch (err) {
      console.warn("[db] push inicial pendiente (se reintentará con el auto-sync):", err)
    }

    await setTursoCredentials(options)
    notifyChange()
    return db
  } catch (err) {
    console.error("[db] bind con Turso falló, restaurando modo local:", err)
    currentState = null
    await removeLocalDbFiles().catch(() => undefined)
    await attachLocal()
    await restoreSnapshotIntoLocal(snapshot)
    throw err
  }
}

export async function disconnectTurso(): Promise<AppDatabase> {
  await closeCurrent()
  await clearTursoCredentials().catch((err) =>
    console.error("[db] no se pudieron borrar las credenciales:", err)
  )
  return attachLocal()
}

export async function syncNow(): Promise<void> {
  if (!currentState || currentState.mode !== "synced") {
    throw new Error("la sincronización con Turso no está activa")
  }
  await currentState.database.sync()
}

export interface DbTableStat {
  name: string
  rows: number
}

export interface DatabaseDiagnostics {
  open: boolean
  mode: DbMode
  remoteUrl: string | null
  localPath: string | null
  bundledMigrations: number
  appliedMigrations: number | null
  tables: DbTableStat[]
  totalRows: number
  hasData: boolean
}

export async function collectDatabaseDiagnostics(): Promise<DatabaseDiagnostics> {
  const base: DatabaseDiagnostics = {
    open: false,
    mode: "local",
    remoteUrl: null,
    localPath: null,
    bundledMigrations: bundledMigrationCount,
    appliedMigrations: null,
    tables: [],
    totalRows: 0,
    hasData: false,
  }

  if (!currentState) return base

  const database = currentState.database
  const tables = await database.select<{ name: string }[]>(EXPORT_TABLES_SQL)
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
    mode: currentState.mode,
    remoteUrl: currentState.remoteUrl,
    localPath: database.path,
    bundledMigrations: bundledMigrationCount,
    appliedMigrations,
    tables: stats.sort((a, b) => a.name.localeCompare(b.name)),
    totalRows,
    hasData: totalRows > 0,
  }
}

export async function resetLocalDatabase(): Promise<AppDatabase> {
  await closeCurrent()
  await invoke("backup_local_db").catch((err) =>
    console.error("[db] backup previo al reset falló:", err)
  )
  await invoke("remove_local_db_files")
  return attachLocal()
}
