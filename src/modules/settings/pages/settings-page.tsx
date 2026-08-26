import { useQueryClient } from "@tanstack/react-query"
import { invoke } from "@tauri-apps/api/core"
import {
  ArrowDownToLineIcon,
  DatabaseZapIcon,
  LoaderCircleIcon,
  RefreshCwIcon,
  Settings2Icon,
} from "lucide-react"
import { useEffect, useState } from "react"
import { toast } from "sonner"

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { resetLocalDatabase } from "@/lib/db"
import { formatDbError } from "@/lib/db/errors"
import { useSessionStore } from "@/lib/stores/session"
import { AppShell, useAppUpdates } from "@/modules/shared"

interface DbFileInfo {
  path: string
  exists: boolean
  size_bytes: number
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

function StorageCard() {
  const queryClient = useQueryClient()
  const [fileInfo, setFileInfo] = useState<DbFileInfo | null>(null)
  const [resetting, setResetting] = useState(false)

  useEffect(() => {
    invoke<DbFileInfo>("db_file_info")
      .then(setFileInfo)
      .catch((err) => console.error("[settings] db_file_info falló:", err))
  }, [])

  async function handleBackup() {
    try {
      await invoke("backup_local_db")
      toast.success("Backup creado (aula-pro.backup.db)")
    } catch (err) {
      toast.error(String(err))
    }
  }

  async function handleReset() {
    setResetting(true)
    try {
      await resetLocalDatabase()
      useSessionStore.getState().clearSession()
      queryClient.clear()
      toast.success("Base de datos reiniciada desde cero")
    } catch (err) {
      toast.error(formatDbError(err))
    } finally {
      setResetting(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <DatabaseZapIcon className="size-4 text-primary" />
          Tus datos
        </CardTitle>
        <CardDescription>
          Todo vive en un solo archivo SQLite en este equipo. Nada sale de tu computadora.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3 text-sm">
        <div className="rounded-md border bg-muted/40 px-3 py-2">
          <p className="text-xs text-muted-foreground">Ubicación</p>
          <p className="truncate font-mono text-xs">{fileInfo?.path ?? "…"}</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Tamaño: {fileInfo ? formatBytes(fileInfo.size_bytes) : "…"}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="outline" onClick={() => void handleBackup()}>
            Crear backup
          </Button>
          <AlertDialog>
            <AlertDialogTrigger
              render={<Button size="sm" variant="destructive" disabled={resetting} />}
            >
              {resetting ? <LoaderCircleIcon className="animate-spin" /> : null}
              Reiniciar base de datos
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>¿Reiniciar la base de datos?</AlertDialogTitle>
                <AlertDialogDescription>
                  Se crea un backup automático y luego se elimina el archivo para empezar de cero.
                  Volverás al onboarding inicial.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                <AlertDialogAction variant="destructive" onClick={() => void handleReset()}>
                  Reiniciar
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </CardContent>
    </Card>
  )
}

export function SettingsPage() {
  return (
    <AppShell>
      <div className="flex flex-1 flex-col gap-6 p-6">
        <div className="flex items-center gap-3">
          <Settings2Icon className="size-8 text-primary" />
          <div>
            <h1 className="text-2xl font-bold">Configuración</h1>
            <p className="text-muted-foreground">Preferencias de tu aula</p>
          </div>
        </div>

        <div className="flex max-w-2xl flex-col gap-4">
          <UpdatesCard />
          <StorageCard />
        </div>
      </div>
    </AppShell>
  )
}

function formatProgress(downloadedBytes: number, totalBytes: number | null): string {
  const downloadedMb = (downloadedBytes / (1024 * 1024)).toFixed(1)
  if (!totalBytes) return `${downloadedMb} MB`
  const totalMb = (totalBytes / (1024 * 1024)).toFixed(1)
  const percent = Math.min(100, Math.round((downloadedBytes / totalBytes) * 100))
  return `${percent}% (${downloadedMb} MB de ${totalMb} MB)`
}

function UpdatesCard() {
  const { update, status, error, progress, currentVersion, checkForUpdate, install } =
    useAppUpdates()

  const checking = status === "checking"
  const downloading = status === "downloading" || status === "installing"

  async function handleCheck() {
    const result = await checkForUpdate()

    if (!result.ok) {
      toast.error("No se pudo buscar actualizaciones", {
        description: result.errorMessage ?? undefined,
      })
      return
    }

    if (!result.update) {
      toast.success(`Ya tienes la última versión (${result.currentVersion})`)
    }
  }

  function handleInstall() {
    void install()
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <RefreshCwIcon className="size-4 text-primary" />
          Actualizaciones
        </CardTitle>
        <CardDescription>
          La app busca novedades automáticamente al abrirla. También puedes buscarlas aquí.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3 text-sm">
        <div className="rounded-md border bg-muted/40 px-3 py-2">
          <p className="text-xs text-muted-foreground">Versión instalada</p>
          <p className="font-mono text-xs">{currentVersion}</p>
        </div>

        {error ? <p className="text-xs text-destructive">{error}</p> : null}

        {update ? (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-primary/30 bg-primary/5 px-3 py-2">
            <span className="flex flex-col gap-0.5">
              <span className="text-sm font-medium">Versión {update.version} disponible</span>
              {downloading && progress ? (
                <span className="text-xs text-muted-foreground">
                  Descargando… {formatProgress(progress.downloadedBytes, progress.totalBytes)}
                </span>
              ) : (
                <span className="text-xs text-muted-foreground">
                  Se descarga e instala en un clic. La app se reinicia sola.
                </span>
              )}
            </span>
            <Button
              size="sm"
              onClick={handleInstall}
              disabled={downloading || status === "installed"}
            >
              {status === "installed" ? (
                "Instalada"
              ) : (
                <>
                  <ArrowDownToLineIcon />
                  Instalar
                </>
              )}
            </Button>
          </div>
        ) : (
          <div>
            <Button
              size="sm"
              variant="outline"
              onClick={() => void handleCheck()}
              disabled={checking}
            >
              {checking ? <LoaderCircleIcon className="animate-spin" /> : null}
              Buscar actualizaciones
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
