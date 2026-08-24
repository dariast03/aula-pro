import { useQueryClient } from "@tanstack/react-query"
import { invoke } from "@tauri-apps/api/core"
import { DatabaseZapIcon, LoaderCircleIcon } from "lucide-react"
import { Settings2Icon } from "lucide-react"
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
import { AppShell } from "@/modules/shared"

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
          <StorageCard />
        </div>
      </div>
    </AppShell>
  )
}
