import { useQueryClient } from "@tanstack/react-query"
import { invoke } from "@tauri-apps/api/core"
import {
  CloudUploadIcon,
  DatabaseZapIcon,
  LoaderCircleIcon,
  RefreshCwIcon,
  Trash2Icon,
} from "lucide-react"
import { useCallback, useEffect, useState } from "react"
import { toast } from "sonner"

import { DebugSection, KeyValueGrid, type GridEntry } from "@/components/debug-panel"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  collectDatabaseDiagnostics,
  bundledMigrationCount,
  disconnectTurso,
  getDbMode,
  resetLocalDatabase,
  subscribeDbChange,
  syncNow,
  type DatabaseDiagnostics,
} from "@/lib/db"
import { formatDbError } from "@/lib/db/errors"
import { isTauri } from "@/lib/tauri"

interface DbFileInfo {
  path: string
  exists: boolean
  size_bytes: number
  wal_size_bytes: number | null
  shm_size_bytes: number | null
}

function formatBytes(bytes: number | null | undefined): string {
  if (bytes === null || bytes === undefined) return "n/d"
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

export function DbDebugTab({ isBottomDock }: { isBottomDock: boolean }) {
  const [diag, setDiag] = useState<DatabaseDiagnostics | null>(null)
  const [fileInfo, setFileInfo] = useState<DbFileInfo | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [refreshing, setRefreshing] = useState(false)
  const [resetOpen, setResetOpen] = useState(false)
  const [resetting, setResetting] = useState(false)
  const queryClientRef = useQueryClient()

  const refresh = useCallback(async () => {
    setRefreshing(true)
    try {
      const diagnostics = await collectDatabaseDiagnostics()
      setDiag(diagnostics)
      setError(null)
      if (isTauri()) {
        try {
          setFileInfo(await invoke<DbFileInfo>("db_file_info"))
        } catch (err) {
          console.error("[debug-db] db_file_info falló:", err)
          setFileInfo(null)
        }
      }
    } catch (err) {
      setError(formatDbError(err))
    } finally {
      setRefreshing(false)
    }
  }, [])

  useEffect(() => {
    void refresh()
    return subscribeDbChange(() => {
      void refresh()
    })
  }, [refresh])

  async function handleSyncNow() {
    try {
      await syncNow()
      toast.success("Sincronización completada")
    } catch (err) {
      toast.error(formatDbError(err))
    } finally {
      await refresh()
    }
  }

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
      if (getDbMode() === "synced") {
        await disconnectTurso()
      }
      await resetLocalDatabase()
      queryClientRef.clear()
      toast.success("Base de datos reiniciada desde cero")
      await refresh()
    } catch (err) {
      toast.error(formatDbError(err))
    } finally {
      setResetting(false)
      setResetOpen(false)
    }
  }

  const synced = diag?.mode === "synced"

  const connectionEntries: GridEntry[] = [
    ["Modo", diag ? (diag.mode === "synced" ? "synced (Turso)" : "local") : "cerrada"],
    ["Remota", diag?.remoteUrl ?? "(sin vincular)"],
    ["Abierta", String(diag?.open ?? false)],
    ["Archivo", fileInfo ? fileInfo.path : (diag?.localPath ?? "n/d")],
    [
      "Tamaño",
      fileInfo
        ? `${formatBytes(fileInfo.size_bytes)}${fileInfo.wal_size_bytes ? ` (+wal ${formatBytes(fileInfo.wal_size_bytes)})` : ""}`
        : "n/d",
    ],
    ["Existe", String(fileInfo?.exists ?? false)],
  ]

  const migrationEntries: GridEntry[] = [
    ["Empaquetadas", String(diag?.bundledMigrations ?? bundledMigrationCount)],
    [
      "Aplicadas",
      diag === null || diag.appliedMigrations === null ? "n/d" : String(diag.appliedMigrations),
    ],
    [
      "Estado",
      diag === null || diag.appliedMigrations === null
        ? "desconocido"
        : diag.appliedMigrations >= diag.bundledMigrations
          ? "al día"
          : "pendientes",
    ],
  ]

  return (
    <div className={cnLayout(isBottomDock)}>
      <DebugSection
        title="Estado"
        description="Modo de apertura, ubicación del archivo local y vínculo con Turso."
        bodyClassName="space-y-2"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <Badge variant={synced ? "default" : "outline"}>{synced ? "synced" : "local"}</Badge>
            {diag?.hasData ? (
              <Badge variant="secondary">{diag.totalRows} filas</Badge>
            ) : (
              <Badge variant="outline">vacía</Badge>
            )}
          </div>
          <Button variant="ghost" size="sm" disabled={refreshing} onClick={() => void refresh()}>
            <RefreshCwIcon className={refreshing ? "animate-spin" : undefined} />
            Refrescar
          </Button>
        </div>
        {error ? (
          <p className="rounded-md border border-destructive/30 bg-destructive/10 p-2 text-[11px] text-destructive">
            {error}
          </p>
        ) : null}
        <KeyValueGrid entries={connectionEntries} />
      </DebugSection>

      <DebugSection title="Migraciones" description="Migraciones empaquetadas vs aplicadas.">
        <KeyValueGrid entries={migrationEntries} />
      </DebugSection>

      <DebugSection
        title="Tablas"
        description="Filas por tabla en el archivo local."
        bodyClassName="min-h-0"
      >
        {diag && diag.tables.length > 0 ? (
          <ul className={cnTableList(isBottomDock)}>
            {diag.tables.map((table) => (
              <li
                key={table.name}
                className="flex items-center justify-between gap-2 rounded-md border border-border/20 bg-card px-2 py-1 text-[11px]"
              >
                <span className="truncate font-mono">{table.name}</span>
                <span className="font-mono text-muted-foreground">
                  {table.rows < 0 ? "error" : table.rows}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-xs text-muted-foreground">Sin tablas todavía.</p>
        )}
      </DebugSection>

      <DebugSection title="Acciones" description="Operaciones destructivas sobre la base local.">
        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            disabled={!synced}
            onClick={() => void handleSyncNow()}
          >
            <CloudUploadIcon />
            Sincronizar ahora
          </Button>
          <Button size="sm" variant="outline" onClick={() => void handleBackup()}>
            Crear backup
          </Button>
          <Button
            size="sm"
            variant="destructive"
            disabled={resetting}
            onClick={() => setResetOpen(true)}
          >
            <Trash2Icon />
            Resetear BD local
          </Button>
        </div>

        <AlertDialog open={resetOpen} onOpenChange={setResetOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>¿Reiniciar la base de datos?</AlertDialogTitle>
              <AlertDialogDescription>
                Se crea un backup automático y luego se elimina el archivo local para empezar de
                cero. Al reabrir se aplican las migraciones y verás el onboarding otra vez.
                {synced ? " También se desvinculará Turso (las credenciales se borran)." : ""}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancelar</AlertDialogCancel>
              <AlertDialogAction
                variant="destructive"
                disabled={resetting}
                onClick={() => void handleReset()}
              >
                {resetting ? <LoaderCircleIcon className="animate-spin" /> : <DatabaseZapIcon />}
                Resetear
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </DebugSection>
    </div>
  )
}

function cnLayout(isBottomDock: boolean): string {
  return isBottomDock
    ? "grid min-h-full content-start gap-3 pr-1 xl:grid-cols-2"
    : "h-full space-y-3 overflow-y-auto pr-1"
}

function cnTableList(isBottomDock: boolean): string {
  return isBottomDock
    ? "h-full max-h-40 space-y-1 overflow-y-auto pr-1"
    : "max-h-44 space-y-1 overflow-y-auto pr-1"
}
