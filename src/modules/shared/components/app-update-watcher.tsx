import { useEffect, useRef } from "react"
import { toast } from "sonner"

import { isTauri } from "@/lib/tauri"

import { useAppUpdates } from "../hooks/use-app-updates"

const DOWNLOAD_TOAST_ID = "app-update-download"

function formatBytes(bytes: number): string {
  const mb = bytes / (1024 * 1024)
  return `${mb.toFixed(1)} MB`
}

export function AppUpdateWatcher() {
  const { status, error, progress, checkForUpdate, install } = useAppUpdates()

  const checkRef = useRef(checkForUpdate)
  const installRef = useRef(install)

  useEffect(() => {
    checkRef.current = checkForUpdate
    installRef.current = install
  })

  useEffect(() => {
    if (!isTauri()) return

    const timer = setTimeout(
      () =>
        void checkRef.current().then(({ update: found }) => {
          if (!found) return

          toast.info(`Nueva versión ${found.version} disponible`, {
            description: found.body?.trim()
              ? found.body.trim()
              : "Tu app se actualizará a la última versión.",
            action: {
              label: "Actualizar",
              onClick: () => void installRef.current(),
            },
            duration: Infinity,
          })
        }),
      3_000
    )

    return () => clearTimeout(timer)
  }, [])

  useEffect(() => {
    if (status === "downloading" || status === "installing") {
      const total = progress?.totalBytes ?? null
      const downloaded = progress?.downloadedBytes ?? 0
      const label =
        total !== null
          ? `Descargando actualización… ${Math.min(100, Math.round((downloaded / total) * 100))}% (${formatBytes(downloaded)} de ${formatBytes(total)})`
          : `Descargando actualización… ${formatBytes(downloaded)}`

      toast.loading(label, { id: DOWNLOAD_TOAST_ID })
      return
    }

    if (status === "installed") {
      toast.dismiss(DOWNLOAD_TOAST_ID)
      toast.success("Actualización instalada", {
        description: "La app se reinicia sola en unos segundos.",
      })
      return
    }

    if (error && status === "available") {
      toast.dismiss(DOWNLOAD_TOAST_ID)
      toast.error("No se pudo descargar la actualización", { description: error })
    }
  }, [status, progress, error])

  return null
}
