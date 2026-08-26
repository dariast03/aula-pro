import { openPath, revealItemInDir } from "@tauri-apps/plugin-opener"
import { ExternalLinkIcon, FolderOpenIcon, PrinterIcon, XIcon } from "lucide-react"
import { useEffect, useMemo, useRef } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"

interface ExportResultCardProps {
  fileName: string
  filePath: string
  bytes: Uint8Array
  onClose: () => void
}

export function ExportResultCard({ fileName, filePath, bytes, onClose }: ExportResultCardProps) {
  const iframeRef = useRef<HTMLIFrameElement>(null)

  const blobUrl = useMemo(() => {
    const blob = new Blob([bytes as unknown as BlobPart], {
      type: "application/pdf",
    })
    return URL.createObjectURL(blob)
  }, [bytes])

  useEffect(() => {
    return () => URL.revokeObjectURL(blobUrl)
  }, [blobUrl])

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

  return (
    <Card className="overflow-hidden">
      <CardHeader className="pb-3">
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <CardTitle className="flex items-center gap-2 text-base">Exportación lista</CardTitle>
          <CardDescription className="truncate font-mono text-xs" title={filePath}>
            {fileName} · {filePath}
          </CardDescription>
        </div>
        <CardAction>
          <Button variant="ghost" size="icon-sm" aria-label="Cerrar" onClick={onClose}>
            <XIcon />
          </Button>
        </CardAction>
      </CardHeader>

      <CardContent className="flex flex-col gap-4">
        {/* En Tauri (WebView2/WKWebView) el visor PDF nativo funciona mejor
            con iframe + blob URL que con embed/object. iframe expone
            contentWindow para imprimir y respeta mejor el CSP (blob:).
            Si el visor no está disponible, el fallback es el enlace "Abrir". */}
        <div className="overflow-hidden rounded-xl border bg-muted/30">
          <iframe
            ref={iframeRef}
            src={blobUrl}
            title={`Vista previa – ${fileName}`}
            className="h-[min(68vh,720px)] w-full bg-white"
            // allow printing from inside the frame
          />
        </div>

        <p className="text-xs text-muted-foreground">
          Si no ves la vista previa, usa <span className="font-medium">Abrir</span> para ver el PDF
          en tu lector predeterminado.
        </p>

        <div className="flex flex-wrap gap-2">
          <Button onClick={() => void handleOpen()}>
            <ExternalLinkIcon />
            Abrir
          </Button>
          <Button variant="outline" onClick={() => void handleReveal()}>
            <FolderOpenIcon />
            Abrir ubicación
          </Button>
          <Button variant="outline" onClick={handlePrint}>
            <PrinterIcon />
            Imprimir
          </Button>
          <Button variant="ghost" onClick={onClose} className="ms-auto">
            Cerrar
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
