import { useEffect, useRef, useState } from "react"

interface GradeCellProps {
  value: number | null
  maxScore: number
  onChange: (value: number | null) => void
}

function parseRaw(raw: string): number | null | "invalid" {
  if (raw.trim() === "") return null
  const n = Number(raw.replace(",", "."))
  return Number.isNaN(n) ? "invalid" : n
}

export function GradeCell({ value, maxScore, onChange }: GradeCellProps) {
  const [draft, setDraft] = useState(value === null ? "" : String(value))
  const focused = useRef(false)

  useEffect(() => {
    if (!focused.current) setDraft(value === null ? "" : String(value))
  }, [value])

  function commitSoft(raw: string) {
    const n = parseRaw(raw)
    if (n === null) {
      onChange(null)
      return
    }
    if (n === "invalid") return // entrada intermedia inválida (ej. "-", "1.")
    if (n < 0 || n > maxScore) {
      onChange(maxScore)
      return
    }
    onChange(n)
  }

  function commitHard(raw: string) {
    const n = parseRaw(raw)
    if (n === null) {
      onChange(null)
      return
    }
    // Fuera de rango o no numérico → se fija en la nota máxima.
    onChange(n === "invalid" || n < 0 || n > maxScore ? maxScore : n)
  }

  return (
    <input
      type="text"
      inputMode="decimal"
      aria-label={`Nota, máximo ${maxScore}`}
      value={draft}
      onFocus={() => {
        focused.current = true
      }}
      onChange={(e) => {
        setDraft(e.target.value)
        commitSoft(e.target.value)
      }}
      onBlur={(e) => {
        focused.current = false
        commitHard(e.target.value)
        setDraft(value === null ? "" : String(value))
      }}
      className="h-8 w-full rounded-sm border border-transparent bg-transparent px-1 text-right text-sm tabular-nums outline-none focus:border-input focus:bg-background"
    />
  )
}
