import { getDb, type AppDatabase } from "@/lib/db"

export async function runDb<T>(operation: (db: AppDatabase) => Promise<T>): Promise<T> {
  const db = await getDb()
  return operation(db)
}
