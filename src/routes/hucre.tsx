import { createFileRoute } from "@tanstack/react-router"
import { open, save } from "@tauri-apps/plugin-dialog"
import { readFile, writeFile } from "@tauri-apps/plugin-fs"
import { parseCsvObjects, writeCsvObjects } from "hucre/csv"
import { readXlsx, writeXlsx } from "hucre/xlsx"
import { Download, Upload, FileSpreadsheet, FileText, CheckCircle, AlertCircle } from "lucide-react"
import type { CSSProperties } from "react"
import { useState, useCallback } from "react"

import { AppSidebar } from "@/components/app-sidebar"
import { SiteHeader } from "@/components/site-header"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { TooltipProvider } from "@/components/ui/tooltip"

const productos = [
  { nombre: "Widget A", precio: 9.99, stock: 142, categoria: "Electrónica" },
  { nombre: "Gadget B", precio: 24.5, stock: 87, categoria: "Hogar" },
  { nombre: "Pro C", precio: 99.99, stock: 34, categoria: "Oficina" },
  { nombre: "Tool D", precio: 15.75, stock: 210, categoria: "Herramientas" },
  { nombre: "Kit E", precio: 45.0, stock: 56, categoria: "Electrónica" },
]

export default function HucreDemoPage() {
  const [status, setStatus] = useState<string>("")
  const [isError, setIsError] = useState(false)

  const handleWriteXlsx = useCallback(async () => {
    try {
      setStatus("Generando archivo XLSX...")
      setIsError(false)

      const buffer = await writeXlsx({
        sheets: [
          {
            name: "Productos",
            columns: [
              { header: "Nombre", key: "nombre", width: 25 },
              { header: "Precio", key: "precio", width: 15, numFmt: "$#,##0.00" },
              { header: "Stock", key: "stock", width: 10 },
              { header: "Categoría", key: "categoria", width: 20 },
            ],
            data: productos,
            freezePane: { rows: 1 },
            autoFilter: { range: "A1:D6" },
          },
        ],
      })

      const filePath = await save({
        defaultPath: "productos.xlsx",
        filters: [{ name: "Excel", extensions: ["xlsx"] }],
      })

      if (filePath) {
        await writeFile(filePath, new Uint8Array(buffer))
        setStatus(`Archivo XLSX guardado en:\n${filePath}`)
      } else {
        setStatus("Guardado cancelado")
      }
    } catch (err) {
      setIsError(true)
      setStatus(
        `Error al generar XLSX: ${err instanceof Error ? err.message : "Error desconocido"}`
      )
    }
  }, [])

  const handleWriteCsv = useCallback(async () => {
    try {
      setStatus("Generando archivo CSV...")
      setIsError(false)

      const csvContent = writeCsvObjects(productos, {
        headers: ["nombre", "precio", "stock", "categoria"],
      })

      const filePath = await save({
        defaultPath: "productos.csv",
        filters: [{ name: "CSV", extensions: ["csv"] }],
      })

      if (filePath) {
        await writeFile(filePath, new TextEncoder().encode(csvContent))
        setStatus(`Archivo CSV guardado en:\n${filePath}`)
      } else {
        setStatus("Guardado cancelado")
      }
    } catch (err) {
      setIsError(true)
      setStatus(`Error al generar CSV: ${err instanceof Error ? err.message : "Error desconocido"}`)
    }
  }, [])

  const handleReadXlsx = useCallback(async () => {
    try {
      setIsError(false)

      const selected = await open({
        multiple: false,
        filters: [{ name: "Excel", extensions: ["xlsx"] }],
      })

      if (!selected) {
        setStatus("Selección cancelada")
        return
      }

      setStatus("Leyendo archivo XLSX...")
      const filePath = selected as string
      const fileData = await readFile(filePath)
      const workbook = await readXlsx(fileData)

      let info = `Archivo: ${filePath.split(/[/\\]/).pop()}\n`
      info += `Hojas: ${workbook.sheets.length}\n\n`

      for (const sheet of workbook.sheets) {
        info += `Hoja: ${sheet.name}\n`
        info += `Filas: ${sheet.rows.length}\n`

        if (sheet.rows.length > 0) {
          info += `Primera fila: ${JSON.stringify(sheet.rows[0])}\n`
        }
        info += "\n"
      }

      setStatus(info)
    } catch (err) {
      setIsError(true)
      setStatus(`Error al leer XLSX: ${err instanceof Error ? err.message : "Error desconocido"}`)
    }
  }, [])

  const handleReadCsv = useCallback(async () => {
    try {
      setIsError(false)

      const selected = await open({
        multiple: false,
        filters: [{ name: "CSV", extensions: ["csv"] }],
      })

      if (!selected) {
        setStatus("Selección cancelada")
        return
      }

      setStatus("Leyendo archivo CSV...")
      const filePath = selected as string
      const fileData = await readFile(filePath)
      const text = new TextDecoder().decode(fileData)
      const result = parseCsvObjects(text, { header: true })

      let info = `Archivo: ${filePath.split(/[/\\]/).pop()}\n`
      info += `Filas: ${result.data.length}\n`
      info += `Encabezados: ${JSON.stringify(result.headers)}\n\n`

      if (result.data.length > 0) {
        info += `Primeras 3 filas:\n`
        for (let i = 0; i < Math.min(3, result.data.length); i++) {
          info += `  ${JSON.stringify(result.data[i])}\n`
        }
      }

      setStatus(info)
    } catch (err) {
      setIsError(true)
      setStatus(`Error al leer CSV: ${err instanceof Error ? err.message : "Error desconocido"}`)
    }
  }, [])

  const handleReadFromText = useCallback(async () => {
    try {
      setStatus("Generando XLSX desde datos hardcodeados y leyendo...")
      setIsError(false)

      const buffer = await writeXlsx({
        sheets: [
          {
            name: "Test Data",
            columns: [
              { header: "ID", key: "id", width: 8 },
              { header: "Nombre", key: "nombre", width: 20 },
              { header: "Valor", key: "valor", width: 12, numFmt: "$#,##0.00" },
            ],
            data: [
              { id: 1, nombre: "Item Alpha", valor: 125.5 },
              { id: 2, nombre: "Item Beta", valor: 89.99 },
              { id: 3, nombre: "Item Gamma", valor: 250.0 },
            ],
          },
        ],
      })

      const workbook = await readXlsx(buffer)

      let info = "XLSX generado y leído exitosamente!\n\n"
      for (const sheet of workbook.sheets) {
        info += `Hoja: ${sheet.name}\n`
        info += `Filas: ${sheet.rows.length}\n`
        for (const row of sheet.rows) {
          info += `  ${JSON.stringify(row)}\n`
        }
      }

      setStatus(info)
    } catch (err) {
      setIsError(true)
      setStatus(`Error: ${err instanceof Error ? err.message : "Error desconocido"}`)
    }
  }, [])

  return (
    <TooltipProvider>
      <SidebarProvider
        style={
          {
            "--sidebar-width": "calc(var(--spacing) * 72)",
            "--header-height": "calc(var(--spacing) * 12)",
          } as CSSProperties
        }
      >
        <AppSidebar variant="inset" />
        <SidebarInset>
          <SiteHeader />
          <div className="flex flex-1 flex-col gap-6 p-6">
            <div className="flex items-center gap-3">
              <FileSpreadsheet className="size-8 text-primary" />
              <div>
                <h1 className="text-2xl font-bold">Hucre Spreadsheet Engine</h1>
                <p className="text-muted-foreground">
                  Prueba de lectura y escritura de archivos XLSX y CSV
                </p>
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Download className="size-4" />
                    Escribir XLSX
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="mb-3 text-sm text-muted-foreground">
                    Genera un archivo Excel con datos de productos
                  </p>
                  <Button onClick={handleWriteXlsx} className="w-full">
                    <Download className="mr-2 size-4" />
                    Guardar .xlsx
                  </Button>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <FileText className="size-4" />
                    Escribir CSV
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="mb-3 text-sm text-muted-foreground">
                    Genera un archivo CSV con los mismos datos
                  </p>
                  <Button onClick={handleWriteCsv} className="w-full" variant="outline">
                    <FileText className="mr-2 size-4" />
                    Guardar .csv
                  </Button>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Upload className="size-4" />
                    Leer XLSX
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="mb-3 text-sm text-muted-foreground">
                    Selecciona un archivo XLSX para inspeccionar su contenido
                  </p>
                  <Button onClick={handleReadXlsx} className="w-full" variant="secondary">
                    <Upload className="mr-2 size-4" />
                    Abrir archivo
                  </Button>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <FileText className="size-4" />
                    Leer CSV
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="mb-3 text-sm text-muted-foreground">
                    Selecciona un archivo CSV para inspeccionar su contenido
                  </p>
                  <Button onClick={handleReadCsv} className="w-full" variant="secondary">
                    <FileText className="mr-2 size-4" />
                    Abrir archivo
                  </Button>
                </CardContent>
              </Card>

              <Card className="md:col-span-2">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <CheckCircle className="size-4" />
                    Round-trip Test
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="mb-3 text-sm text-muted-foreground">
                    Genera XLSX → Lee → Verifica integridad de datos
                  </p>
                  <Button onClick={handleReadFromText} className="w-full" variant="default">
                    <CheckCircle className="mr-2 size-4" />
                    Ejecutar round-trip
                  </Button>
                </CardContent>
              </Card>
            </div>

            {status && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    {isError ? (
                      <AlertCircle className="size-4 text-destructive" />
                    ) : (
                      <CheckCircle className="size-4 text-green-500" />
                    )}
                    Resultado
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <pre className="max-h-64 overflow-auto rounded-md bg-muted p-4 text-sm whitespace-pre-wrap">
                    {status}
                  </pre>
                </CardContent>
              </Card>
            )}
          </div>
        </SidebarInset>
      </SidebarProvider>
    </TooltipProvider>
  )
}

export const Route = createFileRoute("/hucre")({
  component: HucreDemoPage,
  ssr: false,
})
