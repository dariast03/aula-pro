import type { PeriodInput } from "./types"

export const PERIOD_TEMPLATES = [
  { id: "semester", label: "Semestral" },
  { id: "trimester", label: "Trimestral" },
  { id: "annual", label: "Anual" },
] as const

export type PeriodTemplateId = (typeof PERIOD_TEMPLATES)[number]["id"]

export function buildTemplatePeriods(templateId: PeriodTemplateId, year: number): PeriodInput[] {
  const y = String(year)
  switch (templateId) {
    case "semester":
      return [
        { name: `SEMESTRE I ${y}`, startDate: `${y}-02-01`, endDate: `${y}-06-30` },
        { name: `SEMESTRE II ${y}`, startDate: `${y}-07-01`, endDate: `${y}-11-30` },
      ]
    case "trimester":
      return [
        { name: `TRIMESTRE I ${y}`, startDate: `${y}-02-01`, endDate: `${y}-04-30` },
        { name: `TRIMESTRE II ${y}`, startDate: `${y}-05-01`, endDate: `${y}-07-31` },
        { name: `TRIMESTRE III ${y}`, startDate: `${y}-08-01`, endDate: `${y}-10-31` },
      ]
    case "annual":
      return [{ name: `AÑO LECTIVO ${y}`, startDate: `${y}-02-01`, endDate: `${y}-11-30` }]
  }
}

export function getPeriodTemplateLabel(templateId: PeriodTemplateId) {
  return PERIOD_TEMPLATES.find((template) => template.id === templateId)?.label ?? templateId
}
