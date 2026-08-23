import { invoke } from "@tauri-apps/api/core"
import { appDataDir } from "@tauri-apps/api/path"
import { Client, Stronghold, type Store } from "@tauri-apps/plugin-stronghold"

export interface TursoCredentials {
  syncUrl: string
  authToken: string
}

const CLIENT_NAME = "aula-pro"
const TURSO_KEY = "turso"

let storePromise: Promise<{ store: Store; save: () => Promise<void> }> | null = null

async function getStore(): Promise<{ store: Store; save: () => Promise<void> }> {
  storePromise ??= (async () => {
    const vaultPath = `${await appDataDir()}vault.hold`
    const password = await invoke<string>("vault_password")
    const stronghold = await Stronghold.load(vaultPath, password)

    let client: Client
    try {
      client = await stronghold.loadClient(CLIENT_NAME)
    } catch {
      client = await stronghold.createClient(CLIENT_NAME)
    }
    return { store: client.getStore(), save: () => stronghold.save() }
  })()
  return storePromise
}

function decode(value: Uint8Array | null): string | null {
  return value === null ? null : new TextDecoder().decode(value)
}

export async function getTursoCredentials(): Promise<TursoCredentials | null> {
  try {
    const { store } = await getStore()
    const raw = decode(await store.get(TURSO_KEY))
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<TursoCredentials>
    if (!parsed.syncUrl || !parsed.authToken) return null
    return { syncUrl: parsed.syncUrl, authToken: parsed.authToken }
  } catch (err) {
    console.error("[secrets] no se pudo leer el stronghold:", err)
    return null
  }
}

export async function setTursoCredentials(credentials: TursoCredentials): Promise<void> {
  const { store, save } = await getStore()
  const bytes = Array.from(new TextEncoder().encode(JSON.stringify(credentials)))
  await store.insert(TURSO_KEY, bytes)
  await save()
}

export async function clearTursoCredentials(): Promise<void> {
  const { store, save } = await getStore()
  await store.remove(TURSO_KEY)
  await save()
}
