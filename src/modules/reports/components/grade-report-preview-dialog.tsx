"use client"

import { useState } from "react"

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Switch } from "@/components/ui/switch"

import type { GradeReportModel } from "../lib/types"
import { GradeReportUiPreview } from "./grade-report-ui-preview"

/**
 * Vista previa DEBUG: react-pdf v4 solo renderiza a PDF (no hay render DOM).
 * Esta vista muestra el MISMO modelo como UI real (DOM inspeccionable con F12),
 * con los mismos anchos/alturas que el documento PDF.
 */
export function GradeReportPreviewDialog({
  model,
  open,
  onOpenChange,
}: {
  model: GradeReportModel | null
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const [simulatePdfOrigin, setSimulatePdfOrigin] = useState(true)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[92vh] w-[min(96vw,84rem)] max-w-[min(96vw,84rem)] flex-col gap-0 overflow-hidden p-0 sm:max-w-[min(96vw,84rem)]">
        <DialogHeader className="shrink-0 px-6 pt-6 pb-3">
          <DialogTitle>Vista previa del reporte (UI)</DialogTitle>
          <DialogDescription>
            Mismo modelo y mismos anchos/alturas que el PDF, renderizado como DOM (inspecciona con
            F12). El toggle reproduce el origen de rotación de react-pdf.
          </DialogDescription>
        </DialogHeader>
        <div className="flex items-center gap-2 px-6 pb-3">
          <Switch
            id="simulate-pdf-origin"
            checked={simulatePdfOrigin}
            onCheckedChange={(checked) => setSimulatePdfOrigin(checked === true)}
          />
          <label htmlFor="simulate-pdf-origin" className="text-xs text-muted-foreground">
            Simular bug de react-pdf (rotación con origen arriba-izquierda)
          </label>
        </div>
        <div className="min-h-0 flex-1 overflow-auto bg-muted/30 px-6 pb-6">
          {model ? (
            <GradeReportUiPreview model={model} simulatePdfOrigin={simulatePdfOrigin} />
          ) : (
            <p className="text-sm text-muted-foreground">Generando vista previa…</p>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
