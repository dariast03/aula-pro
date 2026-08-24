import { parse, wcagLuminance } from "culori"

const HEX_COLOR_RE = /^#[0-9a-f]{6}$/

export function isHexColor(value: unknown): value is string {
  return typeof value === "string" && HEX_COLOR_RE.test(value)
}

export function normalizeColor(value: unknown): string | null {
  return isHexColor(value) ? value.toLowerCase() : null
}

/**
 * Foreground legible para un fondo dado, calculado con luminancia WCAG
 * (mismo enfoque que el theme de qranza). Devuelve undefined cuando no hay
 * color y la card debe usar sus tokens por defecto.
 */
export function foregroundFor(color: string | null | undefined): string | undefined {
  if (!isHexColor(color)) return undefined
  const parsed = parse(color)
  if (!parsed) return undefined
  return wcagLuminance(parsed) > 0.45 ? "#1c1917" : "#fafaf9"
}

/** Paleta curada de Tailwind (tonos 500) para las cards de niveles. */
export const PRESET_AREA_COLORS = [
  "#ef4444",
  "#f97316",
  "#f59e0b",
  "#eab308",
  "#84cc16",
  "#22c55e",
  "#10b981",
  "#14b8a6",
  "#06b6d4",
  "#3b82f6",
  "#6366f1",
  "#8b5cf6",
  "#d946ef",
  "#ec4899",
  "#f43f5e",
] as const
