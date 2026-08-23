import { createFileRoute } from "@tanstack/react-router"
import { open, save } from "@tauri-apps/plugin-dialog"
import { readFile, writeFile } from "@tauri-apps/plugin-fs"
import { parseCsvObjects, writeCsvObjects } from "hucre/csv"
import { readXlsx, writeXlsx } from "hucre/xlsx"
import {
  GraduationCap,
  Download,
  Upload,
  FileText,
  CheckCircle,
  AlertCircle,
  TrendingUp,
} from "lucide-react"
import type { CSSProperties } from "react"
import { useState, useCallback, useMemo } from "react"

import { AppSidebar } from "@/components/app-sidebar"
import { SiteHeader } from "@/components/site-header"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { TooltipProvider } from "@/components/ui/tooltip"

interface Estudiante {
  id: number
  nombre: string
  matematicas: number
  lenguaje: number
  ciencias: number
  promedio: number
}

const estudiantesBase: Omit<Estudiante, "promedio">[] = [
  { id: 1, nombre: "Ana García", matematicas: 9.2, lenguaje: 8.5, ciencias: 9.0 },
  { id: 2, nombre: "Carlos López", matematicas: 7.8, lenguaje: 8.0, ciencias: 7.5 },
  { id: 3, nombre: "María Rodríguez", matematicas: 10.0, lenguaje: 9.8, ciencias: 9.5 },
  { id: 4, nombre: "Pedro Martínez", matematicas: 6.5, lenguaje: 7.0, ciencias: 6.8 },
  { id: 5, nombre: "Laura Sánchez", matematicas: 8.0, lenguaje: 8.5, ciencias: 8.2 },
  { id: 6, nombre: "Diego Hernández", matematicas: 5.5, lenguaje: 6.0, ciencias: 5.8 },
  { id: 7, nombre: "Sofía Torres", matematicas: 9.5, lenguaje: 9.0, ciencias: 9.2 },
  { id: 8, nombre: "Mateo Ramírez", matematicas: 7.0, lenguaje: 7.5, ciencias: 7.2 },
]

function calcularPromedio(e: Omit<Estudiante, "promedio">): number {
  return Math.round(((e.matematicas + e.lenguaje + e.ciencias) / 3) * 10) / 10
}

function getEstado(promedio: number): {
  label: string
  variant: "default" | "secondary" | "destructive" | "outline"
} {
  if (promedio >= 9) return { label: "Sobresaliente", variant: "default" }
  if (promedio >= 7) return { label: "Notable", variant: "secondary" }
  if (promedio >= 5) return { label: "Aprobado", variant: "outline" }
  return { label: "Reprobado", variant: "destructive" }
}

export default function CalificacionesPage() {
  const [status, setStatus] = useState<string>("")
  const [isError, setIsError] = useState(false)
  const [estudiantes, setEstudiantes] = useState<Estudiante[]>(
    estudiantesBase.map((e) => ({ ...e, promedio: calcularPromedio(e) }))
  )

  const estadisticas = useMemo(() => {
    const promedios = estudiantes.map((e) => e.promedio)
    const promedioGeneral = promedios.reduce((a, b) => a + b, 0) / promedios.length
    const aprobados = estudiantes.filter((e) => e.promedio >= 6).length
    const destacados = estudiantes.filter((e) => e.promedio >= 9).length
    return {
      promedioGeneral: Math.round(promedioGeneral * 10) / 10,
      total: estudiantes.length,
      aprobados,
      reprobados: estudiantes.length - aprobados,
      destacados,
    }
  }, [estudiantes])

  const handleExportXlsx = useCallback(async () => {
    try {
      setStatus("Generando archivo de calificaciones...")
      setIsError(false)

      const buffer = await writeXlsx({
        sheets: [
          {
            name: "Calificaciones",
            columns: [
              { header: "ID", key: "id", width: 6 },
              { header: "Nombre", key: "nombre", width: 25 },
              { header: "Matemáticas", key: "matematicas", width: 14, numFmt: "0.0" },
              { header: "Lenguaje", key: "lenguaje", width: 12, numFmt: "0.0" },
              { header: "Ciencias", key: "ciencias", width: 12, numFmt: "0.0" },
              { header: "Promedio", key: "promedio", width: 12, numFmt: "0.0" },
              { header: "Estado", key: "estado", width: 15 },
            ],
            data: estudiantes.map((e) => ({
              ...e,
              estado: getEstado(e.promedio).label,
            })),
            freezePane: { rows: 1 },
            autoFilter: { range: "A1:G9" },
          },
          {
            name: "Resumen",
            columns: [
              { header: "Métrica", key: "metrica", width: 20 },
              { header: "Valor", key: "valor", width: 15 },
            ],
            data: [
              { metrica: "Promedio General", valor: estadisticas.promedioGeneral },
              { metrica: "Total Estudiantes", valor: estadisticas.total },
              { metrica: "Aprobados", valor: estadisticas.aprobados },
              { metrica: "Reprobados", valor: estadisticas.reprobados },
              { metrica: "Destacados (9+)", valor: estadisticas.destacados },
            ],
          },
        ],
      })

      const filePath = await save({
        defaultPath: "calificaciones.xlsx",
        filters: [{ name: "Excel", extensions: ["xlsx"] }],
      })

      if (filePath) {
        await writeFile(filePath, new Uint8Array(buffer))
        setStatus(`Archivo guardado en:\n${filePath}`)
      } else {
        setStatus("Guardado cancelado")
      }
    } catch (err) {
      setIsError(true)
      setStatus(`Error: ${err instanceof Error ? err.message : "Error desconocido"}`)
    }
  }, [estudiantes, estadisticas])

  const handleExportCsv = useCallback(async () => {
    try {
      setStatus("Generando CSV...")
      setIsError(false)

      const csvContent = writeCsvObjects(
        estudiantes.map((e) => ({
          id: e.id,
          nombre: e.nombre,
          matematicas: e.matematicas,
          lenguaje: e.lenguaje,
          ciencias: e.ciencias,
          promedio: e.promedio,
          estado: getEstado(e.promedio).label,
        })),
        { headers: ["id", "nombre", "matematicas", "lenguaje", "ciencias", "promedio", "estado"] }
      )

      const filePath = await save({
        defaultPath: "calificaciones.csv",
        filters: [{ name: "CSV", extensions: ["csv"] }],
      })

      if (filePath) {
        await writeFile(filePath, new TextEncoder().encode(csvContent))
        setStatus(`CSV guardado en:\n${filePath}`)
      } else {
        setStatus("Guardado cancelado")
      }
    } catch (err) {
      setIsError(true)
      setStatus(`Error: ${err instanceof Error ? err.message : "Error desconocido"}`)
    }
  }, [estudiantes])

  const handleImportXlsx = useCallback(async () => {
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

      setStatus("Importando calificaciones...")
      const filePath = selected as string
      const fileData = await readFile(filePath)
      const workbook = await readXlsx(fileData)
      const sheet = workbook.sheets[0]

      if (!sheet) {
        setStatus("El archivo no contiene hojas")
        return
      }

      const imported: Estudiante[] = sheet.rows.slice(1).map((row, i) => {
        const nombre = String(row[1] ?? `Estudiante ${i + 1}`)
        const matematicas = Number(row[2]) || 0
        const lenguaje = Number(row[3]) || 0
        const ciencias = Number(row[4]) || 0
        const promedio = Math.round(((matematicas + lenguaje + ciencias) / 3) * 10) / 10
        return { id: i + 1, nombre, matematicas, lenguaje, ciencias, promedio }
      })

      setEstudiantes(imported)
      setStatus(
        `Importados ${imported.length} estudiantes desde:\n${filePath.split(/[/\\]/).pop()}`
      )
    } catch (err) {
      setIsError(true)
      setStatus(`Error al importar: ${err instanceof Error ? err.message : "Error desconocido"}`)
    }
  }, [])

  const handleImportCsv = useCallback(async () => {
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

      setStatus("Importando calificaciones...")
      const filePath = selected as string
      const fileData = await readFile(filePath)
      const text = new TextDecoder().decode(fileData)
      const result = parseCsvObjects(text, { header: true })

      const imported: Estudiante[] = result.data.map((row, i) => {
        const nombre = String(row["nombre"] ?? row["Nombre"] ?? `Estudiante ${i + 1}`)
        const matematicas = Number(row["matematicas"] ?? row["Matemáticas"]) || 0
        const lenguaje = Number(row["lenguaje"] ?? row["Lenguaje"]) || 0
        const ciencias = Number(row["ciencias"] ?? row["Ciencias"]) || 0
        const promedio = Math.round(((matematicas + lenguaje + ciencias) / 3) * 10) / 10
        return { id: i + 1, nombre, matematicas, lenguaje, ciencias, promedio }
      })

      setEstudiantes(imported)
      setStatus(
        `Importados ${imported.length} estudiantes desde:\n${filePath.split(/[/\\]/).pop()}`
      )
    } catch (err) {
      setIsError(true)
      setStatus(`Error al importar: ${err instanceof Error ? err.message : "Error desconocido"}`)
    }
  }, [])

  const handleReset = useCallback(() => {
    setEstudiantes(estudiantesBase.map((e) => ({ ...e, promedio: calcularPromedio(e) })))
    setStatus("Datos reiniciados")
    setIsError(false)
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
              <GraduationCap className="size-8 text-primary" />
              <div>
                <h1 className="text-2xl font-bold">Calificaciones</h1>
                <p className="text-muted-foreground">Gestión de notas de estudiantes con hucre</p>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm text-muted-foreground">Promedio General</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{estadisticas.promedioGeneral}</div>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm text-muted-foreground">Total Estudiantes</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{estadisticas.total}</div>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm text-muted-foreground">Aprobados</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-green-500">{estadisticas.aprobados}</div>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm text-muted-foreground">Destacados (9+)</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-blue-500">{estadisticas.destacados}</div>
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="size-4" />
                  Lista de Estudiantes
                </CardTitle>
                <div className="flex gap-2">
                  <Button size="sm" onClick={handleImportXlsx} variant="outline">
                    <Upload className="mr-1 size-3" />
                    Importar XLSX
                  </Button>
                  <Button size="sm" onClick={handleImportCsv} variant="outline">
                    <FileText className="mr-1 size-3" />
                    Importar CSV
                  </Button>
                  <Button size="sm" onClick={handleExportXlsx}>
                    <Download className="mr-1 size-3" />
                    Exportar XLSX
                  </Button>
                  <Button size="sm" onClick={handleExportCsv} variant="secondary">
                    <Download className="mr-1 size-3" />
                    Exportar CSV
                  </Button>
                  <Button size="sm" onClick={handleReset} variant="ghost">
                    Reiniciar
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-12">ID</TableHead>
                      <TableHead>Nombre</TableHead>
                      <TableHead className="text-center">Matemáticas</TableHead>
                      <TableHead className="text-center">Lenguaje</TableHead>
                      <TableHead className="text-center">Ciencias</TableHead>
                      <TableHead className="text-center">Promedio</TableHead>
                      <TableHead className="text-center">Estado</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {estudiantes.map((est) => {
                      const estado = getEstado(est.promedio)
                      return (
                        <TableRow key={est.id}>
                          <TableCell className="font-medium">{est.id}</TableCell>
                          <TableCell>{est.nombre}</TableCell>
                          <TableCell className="text-center">
                            {est.matematicas.toFixed(1)}
                          </TableCell>
                          <TableCell className="text-center">{est.lenguaje.toFixed(1)}</TableCell>
                          <TableCell className="text-center">{est.ciencias.toFixed(1)}</TableCell>
                          <TableCell className="text-center font-bold">
                            {est.promedio.toFixed(1)}
                          </TableCell>
                          <TableCell className="text-center">
                            <Badge variant={estado.variant}>{estado.label}</Badge>
                          </TableCell>
                        </TableRow>
                      )
                    })}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>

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
                  <pre className="max-h-32 overflow-auto rounded-md bg-muted p-4 text-sm whitespace-pre-wrap">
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

export const Route = createFileRoute("/calificaciones")({
  component: CalificacionesPage,
  ssr: false,
})
