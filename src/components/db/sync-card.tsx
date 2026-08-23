import {
  CircleAlertIcon,
  CloudOffIcon,
  CloudUploadIcon,
  LoaderCircleIcon,
  RefreshCwIcon,
  UnplugIcon,
  WifiIcon,
} from "lucide-react"
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react"
import { toast } from "sonner"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  connectTurso,
  disconnectTurso,
  getDbMode,
  getSyncUrl,
  subscribeDbChange,
  syncNow,
} from "@/lib/db"
import { formatDbError } from "@/lib/db/errors"

const LS_INTERVAL_KEY = "sync.intervalSec"
const DEFAULT_INTERVAL_SEC = 15

function readInterval(): number {
  try {
    const raw = localStorage.getItem(LS_INTERVAL_KEY)
    return raw === null ? DEFAULT_INTERVAL_SEC : Number(raw)
  } catch {
    return DEFAULT_INTERVAL_SEC
  }
}

function writeInterval(seconds: number): void {
  try {
    localStorage.setItem(LS_INTERVAL_KEY, String(seconds))
  } catch {
    return
  }
}

function formatClock(date: Date): string {
  return date.toLocaleTimeString()
}

export function SyncCard() {
  const [mode, setMode] = useState<"local" | "synced">(getDbMode())
  const [remoteUrl, setRemoteUrl] = useState<string | null>(getSyncUrl())

  const [syncUrl, setSyncUrl] = useState("")
  const [authToken, setAuthToken] = useState("")
  const [connecting, setConnecting] = useState(false)

  const [syncing, setSyncing] = useState(false)
  const [lastSyncAt, setLastSyncAt] = useState<Date | null>(null)
  const [lastSyncError, setLastSyncError] = useState<string | null>(null)

  const [online, setOnline] = useState(navigator.onLine)
  const [intervalSec, setIntervalSec] = useState(readInterval)
  const syncedRef = useRef(false)

  useEffect(
    () =>
      subscribeDbChange(() => {
        setMode(getDbMode())
        setRemoteUrl(getSyncUrl())
      }),
    []
  )

  useEffect(() => {
    const goOnline = () => setOnline(true)
    const goOffline = () => setOnline(false)
    window.addEventListener("online", goOnline)
    window.addEventListener("offline", goOffline)
    return () => {
      window.removeEventListener("online", goOnline)
      window.removeEventListener("offline", goOffline)
    }
  }, [])

  const runSync = useCallback(async (options?: { silent?: boolean }) => {
    const silent = options?.silent ?? false
    if (getDbMode() !== "synced") return
    setSyncing(true)
    try {
      await syncNow()
      setLastSyncAt(new Date())
      setLastSyncError(null)
      if (!silent) toast.success("Sincronización completada")
    } catch (err) {
      const message = formatDbError(err)
      console.error("[sync]", message)
      setLastSyncError(message)
      if (!silent) toast.error(`Sync falló: ${message}`)
    } finally {
      setSyncing(false)
    }
  }, [])

  useEffect(() => {
    if (mode === "synced" && !syncedRef.current) {
      syncedRef.current = true
      void runSync({ silent: true })
    }
    if (mode === "local") syncedRef.current = false
  }, [mode, runSync])

  useEffect(() => {
    if (mode !== "synced" || !intervalSec) return
    const id = window.setInterval(() => {
      if (navigator.onLine) void runSync({ silent: true })
    }, intervalSec * 1000)
    return () => window.clearInterval(id)
  }, [intervalSec, mode, runSync])

  async function handleConnect(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const url = syncUrl.trim()
    const token = authToken.trim()
    if (!url || !token || connecting) return

    setConnecting(true)
    try {
      await connectTurso({ syncUrl: url, authToken: token })
      toast.success("Base de datos vinculada a Turso")
      await runSync({ silent: true })
    } catch (err) {
      console.error("[sync] fallo al vincular:", err)
      toast.error(formatDbError(err))
    } finally {
      setConnecting(false)
    }
  }

  async function handleDisconnect() {
    try {
      await disconnectTurso()
      setLastSyncAt(null)
      setLastSyncError(null)
      toast.success("Desvinculado: trabajando solo con el archivo local")
    } catch (err) {
      console.error("[sync] fallo al desvincular:", err)
      toast.error(formatDbError(err))
    }
  }

  const synced = mode === "synced"

  return (
    <Card className="h-full gap-0 py-0">
      <CardHeader className="border-b px-5 py-4">
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="text-base">Turso Sync</CardTitle>
          <div className="flex items-center gap-1.5">
            <Badge variant={online ? "secondary" : "destructive"}>
              {online ? "con internet" : "sin internet"}
            </Badge>
            <Badge variant={synced ? "default" : "outline"}>
              {synced ? "vinculada" : "solo local"}
            </Badge>
          </div>
        </div>
        <CardDescription>
          Escribe siempre en tu archivo local; la sincronización sube y baja cambios cuando hay
          conexión.
        </CardDescription>
      </CardHeader>

      <CardContent className="flex flex-col gap-3 p-5 text-sm">
        {!synced ? (
          <form className="flex flex-col gap-3" onSubmit={(e) => void handleConnect(e)}>
            <Input
              required
              placeholder="libsql://mi-db-org.turso.io"
              value={syncUrl}
              onChange={(e) => setSyncUrl(e.target.value)}
            />
            <Input
              required
              type="password"
              placeholder="Auth token"
              value={authToken}
              onChange={(e) => setAuthToken(e.target.value)}
            />
            <Button type="submit" disabled={connecting}>
              {connecting ? (
                <>
                  <LoaderCircleIcon className="animate-spin" />
                  Vinculando…
                </>
              ) : (
                <>
                  <CloudUploadIcon />
                  Vincular base de datos
                </>
              )}
            </Button>
          </form>
        ) : (
          <>
            <p className="truncate rounded-md border bg-muted/40 px-3 py-2 font-mono text-xs text-muted-foreground">
              {remoteUrl}
            </p>

            <div className="flex flex-wrap items-center gap-2">
              <Button size="sm" disabled={syncing} onClick={() => void runSync()} variant="outline">
                <RefreshCwIcon className={syncing ? "animate-spin" : undefined} />
                Sincronizar ahora
              </Button>
              <Button
                size="sm"
                variant="ghost"
                disabled={syncing}
                onClick={() => void handleDisconnect()}
              >
                <UnplugIcon />
                Desvincular
              </Button>
            </div>

            <div className="flex items-center justify-between gap-2 border-t pt-3 text-xs text-muted-foreground">
              <span>Auto-sync</span>
              <Select
                value={String(intervalSec)}
                onValueChange={(v) => {
                  const seconds = Number(v)
                  setIntervalSec(seconds)
                  writeInterval(seconds)
                }}
              >
                <SelectTrigger size="sm" className="w-32">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="15">cada 15 s</SelectItem>
                  <SelectItem value="60">cada 60 s</SelectItem>
                  <SelectItem value="0">manual</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center gap-2 border-t pt-3 text-xs">
              {lastSyncError ? (
                <span className="flex min-w-0 items-start gap-1.5 text-destructive">
                  <CircleAlertIcon className="mt-px size-3.5 shrink-0" />
                  <span className="min-w-0 truncate">{lastSyncError}</span>
                </span>
              ) : (
                <span className="flex items-center gap-1.5 text-muted-foreground">
                  {online ? (
                    <WifiIcon className="size-3.5" />
                  ) : (
                    <CloudOffIcon className="size-3.5" />
                  )}
                  {lastSyncAt
                    ? `última sync ${formatClock(lastSyncAt)}`
                    : "esperando primera sincronización"}
                </span>
              )}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  )
}
