import {
  CircleAlertIcon,
  CloudOffIcon,
  CloudUploadIcon,
  LoaderCircleIcon,
  RefreshCwIcon,
  UnplugIcon,
  WifiIcon,
} from "lucide-react"
import { useEffect, useState, type FormEvent } from "react"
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
import { connectTurso, disconnectTurso, getDbMode, getSyncUrl, subscribeDbChange } from "@/lib/db"
import { formatDbError } from "@/lib/db/errors"
import {
  getSyncState,
  readIntervalSec,
  runManualSync,
  setIntervalSec,
  subscribeSyncState,
  type SyncSchedulerState,
} from "@/modules/shared"

export function SyncSection() {
  const [mode, setMode] = useState<"local" | "synced">(getDbMode())
  const [remoteUrl, setRemoteUrl] = useState<string | null>(getSyncUrl())
  const [syncState, setSyncState] = useState<SyncSchedulerState>(getSyncState())

  const [syncUrl, setSyncUrl] = useState("")
  const [authToken, setAuthToken] = useState("")
  const [connecting, setConnecting] = useState(false)

  const [online, setOnline] = useState(navigator.onLine)
  const [intervalSec, setIntervalSecState] = useState(readIntervalSec)

  useEffect(
    () =>
      subscribeDbChange(() => {
        setMode(getDbMode())
        setRemoteUrl(getSyncUrl())
      }),
    []
  )

  useEffect(() => subscribeSyncState(() => setSyncState(getSyncState())), [])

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

  async function handleConnect(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const url = syncUrl.trim()
    const token = authToken.trim()
    if (!url || !token || connecting) return

    setConnecting(true)
    try {
      await connectTurso({ syncUrl: url, authToken: token })
      toast.success("Base de datos vinculada a Turso")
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
      toast.success("Desvinculado: trabajando solo con el archivo local")
    } catch (err) {
      console.error("[sync] fallo al desvincular:", err)
      toast.error(formatDbError(err))
    }
  }

  async function handleSyncNow() {
    try {
      await runManualSync()
      toast.success("Sincronización completada")
    } catch (err) {
      toast.error(`Sync falló: ${formatDbError(err)}`)
    }
  }

  const synced = mode === "synced"

  return (
    <Card className="gap-0 py-0">
      <CardHeader className="border-b px-5 py-4">
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="text-base">Sincronización con Turso</CardTitle>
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
          Escribes siempre en tu archivo local; la sincronización sube y baja cambios cuando hay
          conexión. Puedes trabajar 100% offline y vincular Turso cuando quieras.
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
              <Button
                size="sm"
                disabled={syncState.syncing}
                onClick={() => void handleSyncNow()}
                variant="outline"
              >
                <RefreshCwIcon className={syncState.syncing ? "animate-spin" : undefined} />
                Sincronizar ahora
              </Button>
              <Button size="sm" variant="ghost" onClick={() => void handleDisconnect()}>
                <UnplugIcon />
                Desvincular
              </Button>
            </div>

            <div className="flex items-center justify-between gap-2 border-t pt-3 text-xs text-muted-foreground">
              <span>Auto-sync global</span>
              <Select
                value={String(intervalSec)}
                onValueChange={(value) => {
                  const seconds = Number(value)
                  setIntervalSec(seconds)
                  setIntervalSecState(seconds)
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
              {syncState.lastSyncError ? (
                <span className="flex min-w-0 items-start gap-1.5 text-destructive">
                  <CircleAlertIcon className="mt-px size-3.5 shrink-0" />
                  <span className="min-w-0 truncate">{syncState.lastSyncError}</span>
                </span>
              ) : (
                <span className="flex items-center gap-1.5 text-muted-foreground">
                  {online ? (
                    <WifiIcon className="size-3.5" />
                  ) : (
                    <CloudOffIcon className="size-3.5" />
                  )}
                  {syncState.lastSyncAt
                    ? `última sync ${syncState.lastSyncAt.toLocaleTimeString()}`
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
