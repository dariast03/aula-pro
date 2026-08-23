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
const TURSO_REPLICA_PATH = "sqlite:turso-demo.db"

export { getConfig }

let localDbPromise: Promise<AppDatabase> | null = null

async function initLocalDb(): Promise<AppDatabase> {
  await Database.load(LOCAL_DB_PATH)
  await migrate(LOCAL_DB_PATH, migrations)
  return drizzle(createDrizzleProxy(LOCAL_DB_PATH))
}

export function getLocalDb(): Promise<AppDatabase> {
  localDbPromise ??= initLocalDb()
  return localDbPromise
}

export async function resetLocalDb(): Promise<AppDatabase> {
  localDbPromise = null
  await new Database(LOCAL_DB_PATH).close(LOCAL_DB_PATH).catch(() => undefined)
  return getLocalDb()
}

interface TursoConnection {
  database: Database
  db: AppDatabase
}

let tursoConnection: TursoConnection | null = null

export interface ConnectTursoOptions {
  syncUrl: string
  authToken: string
}

export async function connectTurso(options: ConnectTursoOptions): Promise<AppDatabase> {
  await disconnectTurso()

  const database = await Database.load({
    path: TURSO_REPLICA_PATH,
    syncUrl: options.syncUrl,
    authToken: options.authToken,
  })

  await migrate(database.path, migrations)
  await database.sync()

  tursoConnection = {
    database,
    db: drizzle(createDrizzleProxy(database.path)),
  }
  return tursoConnection.db
}

export function getTursoDb(): AppDatabase | null {
  return tursoConnection?.db ?? null
}

export async function disconnectTurso(): Promise<void> {
  const connection = tursoConnection
  tursoConnection = null
  if (!connection) return

  await connection.database.close(connection.database.path)
}

export async function syncTurso(): Promise<void> {
  if (!tursoConnection) throw new Error("Turso no está conectado")
  await tursoConnection.database.sync()
}
