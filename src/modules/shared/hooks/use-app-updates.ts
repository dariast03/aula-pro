import { getVersion } from "@tauri-apps/api/app"
import { check, type Update } from "@tauri-apps/plugin-updater"
import { useCallback, useEffect, useState } from "react"

import { isTauri } from "@/lib/tauri"

export type AppUpdateStatus =
  | "idle"
  | "checking"
  | "available"
  | "downloading"
  | "installing"
  | "installed"

export interface DownloadProgress {
  downloadedBytes: number
  totalBytes: number | null
}

interface CheckResult {
  ok: boolean
  update: Update | null
  currentVersion: string
  errorMessage: string | null
}

async function fetchCurrentVersion(): Promise<string> {
  if (!isTauri()) return "web"
  return getVersion()
}

export function useAppUpdates() {
  const [update, setUpdate] = useState<Update | null>(null)
  const [status, setStatus] = useState<AppUpdateStatus>("idle")
  const [error, setError] = useState<string | null>(null)
  const [progress, setProgress] = useState<DownloadProgress | null>(null)
  const [currentVersion, setCurrentVersion] = useState<string>("…")

  useEffect(() => {
    void fetchCurrentVersion()
      .then(setCurrentVersion)
      .catch(() => setCurrentVersion("?"))
  }, [])

  const checkForUpdate = useCallback(async (): Promise<CheckResult> => {
    setStatus("checking")
    setError(null)

    try {
      if (!isTauri()) {
        return { ok: true, update: null, currentVersion: currentVersion, errorMessage: null }
      }

      const [found, version] = await Promise.all([check(), fetchCurrentVersion()])
      setUpdate(found)
      setCurrentVersion(version)
      setStatus(found ? "available" : "idle")
      return { ok: true, update: found, currentVersion: version, errorMessage: null }
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err)
      setError(message)
      setStatus("idle")
      return { ok: false, update: null, currentVersion, errorMessage: message }
    }
  }, [currentVersion])

  const install = useCallback(async () => {
    if (!update) return

    setStatus("downloading")
    setError(null)
    setProgress({ downloadedBytes: 0, totalBytes: null })

    try {
      await update.downloadAndInstall((event) => {
        switch (event.event) {
          case "Started":
            setProgress({ downloadedBytes: 0, totalBytes: event.data.contentLength ?? null })
            break
          case "Progress":
            setProgress((prev) =>
              prev
                ? { ...prev, downloadedBytes: prev.downloadedBytes + event.data.chunkLength }
                : prev
            )
            break
          case "Finished":
            setStatus("installing")
            break
        }
      })

      setStatus("installed")
      setUpdate(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
      setStatus(update ? "available" : "idle")
      setProgress(null)
    }
  }, [update])

  return {
    update,
    status,
    error,
    progress,
    currentVersion,
    checkForUpdate,
    install,
  }
}
