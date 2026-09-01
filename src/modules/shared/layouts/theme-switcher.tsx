import { MoonIcon, SunIcon } from "lucide-react"
import { useEffect, useState } from "react"

import { Button } from "@/components/ui/button"

type Theme = "light" | "dark" | "system"

const THEME_CYCLE: Theme[] = ["light", "dark", "system"]

function getSystemTheme(): "light" | "dark" {
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"
}

function applyTheme(theme: Theme) {
  const root = document.documentElement
  if (theme === "system") {
    root.classList.remove("light", "dark")
    root.classList.add(getSystemTheme())
  } else {
    root.classList.remove("light", "dark")
    root.classList.add(theme)
  }
  localStorage.setItem("theme", theme)
}

function getStoredTheme(): Theme {
  const stored = localStorage.getItem("theme") as Theme | null
  return THEME_CYCLE.includes(stored!) ? stored! : "light"
}

export function ThemeSwitcher() {
  const [theme, setTheme] = useState<Theme>("light")

  useEffect(() => {
    const stored = getStoredTheme()
    setTheme(stored)
    applyTheme(stored)
  }, [])

  const cycleTheme = () => {
    const currentIndex = THEME_CYCLE.indexOf(theme)
    const nextTheme = THEME_CYCLE[(currentIndex + 1) % THEME_CYCLE.length]
    setTheme(nextTheme)
    applyTheme(nextTheme)
  }

  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={cycleTheme}
      aria-label={`Tema actual: ${theme}. Click para cambiar`}
    >
      <SunIcon className="size-4 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
      <MoonIcon className="absolute size-4 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
      <span className="sr-only">Cambiar tema</span>
    </Button>
  )
}
