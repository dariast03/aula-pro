import { StartClient } from "@tanstack/react-start/client"
import { StrictMode } from "react"
import { hydrateRoot } from "react-dom/client"

const App = (
  <>
    <StartClient />
  </>
)

hydrateRoot(document, import.meta.env.DEV ? <StrictMode>{App}</StrictMode> : App)
