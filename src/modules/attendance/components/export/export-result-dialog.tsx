import { openPath, revealItemInDir } from "@tauri-apps/plugin-opener"
import { ExternalLinkIcon, FolderOpenIcon, PrinterIcon, SaveIcon } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"

import { saveExportCopy } from "../../lib/export/run-export"

interface ExportResultDialogProps {
  fileName: string
  filePath: string
  bytes: Uint8Array
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function ExportResultDialog({
  fileName,
  filePath,
  bytes,
  open,
  onOpenChange,
}: ExportResultDialogProps) {
  const iframeRef = useRef<HTMLIFrameElement>(null)
  const [blobUrl, setBlobUrl] = useState("")

  // Mismo patrón que el Card que sí mostraba (ver export-result-card.tsx):
  // crear el blob solo cuando el diálogo está abierto y revocar al cerrar.
  useEffect(() => {
    if (!open || !bytes?.length) {
      setBlobUrl("")
      return
    }
    const blob = new Blob([bytes as unknown as BlobPart], { type: "application/pdf" })
    const url = URL.createObjectURL(blob)
    setBlobUrl(url)
    return () => URL.revokeObjectURL(url)
  }, [bytes, open])

  async function handleOpen() {
    try {
      await openPath(filePath)
    } catch (error) {
      console.error(error)
      toast.error(error instanceof Error ? error.message : "No se pudo abrir el archivo")
    }
  }

  async function handleReveal() {
    try {
      await revealItemInDir(filePath)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "No se pudo abrir la ubicación")
    }
  }

  function handlePrint() {
    const iframe = iframeRef.current
    if (!iframe?.contentWindow) {
      toast.error("La vista previa no está lista para imprimir")
      return
    }
    try {
      iframe.contentWindow.focus()
      iframe.contentWindow.print()
    } catch {
      toast.error("No se pudo imprimir. Intenta abrir el PDF e imprimir desde allí.")
    }
  }

  async function handleSaveAs() {
    try {
      const savedPath = await saveExportCopy(bytes, fileName)
      if (savedPath) toast.success(`Copia guardada en ${savedPath}`)
      else toast.info("Guardado cancelado")
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "No se pudo guardar la copia")
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[92vh] w-[min(96vw,72rem)] max-w-[min(96vw,72rem)] flex-col gap-0 overflow-hidden p-0 sm:max-w-[min(96vw,72rem)]">
        <DialogHeader className="shrink-0 px-6 pt-6 pb-3">
          <DialogTitle>Exportación lista</DialogTitle>
          <DialogDescription className="truncate font-mono text-xs" title={filePath}>
            {fileName}
          </DialogDescription>
        </DialogHeader>

        <div className="min-h-0 flex-1 overflow-hidden px-6">
          {/* En Tauri (WebView2/WKWebView) el visor PDF nativo funciona con
              iframe + blob URL (mismo patrón que el Card que sí mostraba).
              Si no se ve, el fallback es Abrir/Guardar como. */}
          <div className="overflow-hidden rounded-xl border bg-muted/30">
            {blobUrl ? (
              <iframe
                ref={iframeRef}
                src={blobUrl}
                title={`Vista previa – ${fileName}`}
                className="h-[min(62vh,640px)] w-full bg-white"
              />
            ) : (
              <div className="flex h-[min(62vh,640px)] w-full items-center justify-center bg-white p-6 text-sm text-muted-foreground">
                Generando vista previa…
              </div>
            )}
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            Guardado en <span className="font-mono">{filePath}</span>
          </p>
        </div>

        <DialogFooter className="mt-4 shrink-0 border-t px-6 py-4 sm:justify-start">
          <div className="flex w-full flex-wrap gap-2">
            <Button onClick={() => void handleOpen()}>
              <ExternalLinkIcon />
              Abrir
            </Button>
            <Button variant="outline" onClick={() => void handleReveal()}>
              <FolderOpenIcon />
              Abrir ubicación
            </Button>
            <Button variant="outline" onClick={() => void handleSaveAs()}>
              <SaveIcon />
              Guardar como…
            </Button>
            <Button variant="outline" onClick={handlePrint}>
              <PrinterIcon />
              Imprimir
            </Button>
            <Button variant="ghost" className="ms-auto" onClick={() => onOpenChange(false)}>
              Cerrar
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
