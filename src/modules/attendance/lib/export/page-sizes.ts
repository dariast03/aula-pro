export type ExportPageSizeId = "carta" | "oficio" | "a4" | "a3"

export interface PageSizeDefinition {
  id: ExportPageSizeId
  label: string
  /** Dimensiones ya en horizontal (puntos PDF: 1 pt = 1/72"). */
  width: number
  height: number
}

/** Tamaños conocidos, horizontal. Default: Carta. */
export const PAGE_SIZE_OPTIONS: PageSizeDefinition[] = [
  { id: "carta", label: "Carta", width: 792, height: 612 },
  { id: "oficio", label: "Oficio", width: 936, height: 612 },
  { id: "a4", label: "A4", width: 841.89, height: 595.28 },
  { id: "a3", label: "A3", width: 1190.55, height: 841.89 },
]

export const DEFAULT_PAGE_SIZE: ExportPageSizeId = "carta"

export function getPageSizeDefinition(id: ExportPageSizeId | undefined): PageSizeDefinition {
  return PAGE_SIZE_OPTIONS.find((option) => option.id === id) ?? PAGE_SIZE_OPTIONS[0]
}
