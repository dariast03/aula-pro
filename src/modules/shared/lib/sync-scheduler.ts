import { getDbMode, subscribeDbChange, syncNow } from "@/lib/db"
import { formatDbError } from "@/lib/db/errors"

const INTERVAL_KEY = "sync.intervalSec"
const DEFAULT_INTERVAL_SEC = 15

export interface SyncSchedulerState {
  syncing: boolean
  lastSyncAt: Date | null
  lastSyncError: string | null
}

let state: SyncSchedulerState = {
  syncing: false,
  lastSyncAt: null,
  lastSyncError: null,
}

const listeners = new Set<() => void>()
let intervalId: number | null = null
let started = false

function notify(): void {
  for (const listener of listeners) listener()
}

export function getSyncState(): SyncSchedulerState {
  return state
}

export function subscribeSyncState(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function readIntervalSec(): number {
  try {
    const raw = localStorage.getItem(INTERVAL_KEY)
    if (raw === null) return DEFAULT_INTERVAL_SEC
    const parsed = Number(raw)
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : DEFAULT_INTERVAL_SEC
  } catch {
    return DEFAULT_INTERVAL_SEC
  }
}

async function runSilentSync(): Promise<void> {
  if (getDbMode() !== "synced" || state.syncing) return
  state = { ...state, syncing: true }
  notify()
  try {
    await syncNow()
    state = { syncing: false, lastSyncAt: new Date(), lastSyncError: null }
  } catch (err) {
    console.error("[sync]", formatDbError(err))
    state = { ...state, syncing: false, lastSyncError: formatDbError(err) }
  } finally {
    notify()
  }
}

export async function runManualSync(): Promise<void> {
  if (getDbMode() !== "synced") {
    throw new Error("la sincronización con Turso no está activa")
  }
  await runSilentSync()
}

function restartTimer(): void {
  if (intervalId !== null) {
    window.clearInterval(intervalId)
    intervalId = null
  }
  const seconds = readIntervalSec()
  if (!seconds) return
  intervalId = window.setInterval(() => {
    if (navigator.onLine) void runSilentSync()
  }, seconds * 1000)
}

export function setIntervalSec(seconds: number): void {
  try {
    localStorage.setItem(INTERVAL_KEY, String(seconds))
  } catch {
    return
  }
  restartTimer()
  notify()
}

export function startAutoSync(): void {
  if (started) return
  started = true

  restartTimer()
  window.addEventListener("online", () => void runSilentSync())
  subscribeDbChange(() => {
    if (getDbMode() === "synced") void runSilentSync()
  })
}
