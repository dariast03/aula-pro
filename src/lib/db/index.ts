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
  await migrate(database.path, migrations)

  currentState = {
    database,
    db: drizzle(createDrizzleProxy(database.path)),
    mode: "local",
    remoteUrl: null,
  }
  notifyChange()
  return currentState.db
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
    await migrate(database.path, migrations)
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

  for (const { name, columns, rows } of snapshot) {
    const columnList = columns.map((column) => `"${column}"`).join(", ")
    const placeholders = columns.map((_, index) => `$${index + 1}`).join(", ")

    for (const row of rows) {
      await database.execute(
        `INSERT OR IGNORE INTO "${name}" (${columnList}) VALUES (${placeholders})`,
        columns.map((column) => row[column])
      )
      importedRows += 1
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
    const importedRows = currentState ? await importSnapshot(currentState.database, snapshot) : 0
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
