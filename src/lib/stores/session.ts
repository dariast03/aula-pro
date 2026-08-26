import { createTauriStore } from "@tauri-store/zustand"
import { create } from "zustand"

export interface SessionState {
  userId: number | null
  tenantId: number | null
  /** El período sobre el que se está trabajando; fuente de verdad del header y los cursos. */
  activePeriodId: number | null
  setUser: (id: number | null) => void
  setTenantId: (id: number | null) => void
  setActivePeriodId: (id: number | null) => void
  clearSession: () => void
  // Requerido por @tauri-store/zustand para serializar el estado completo.
  [key: string]: unknown
}

export const useSessionStore = create<SessionState>((set) => ({
  userId: null,
  tenantId: null,
  activePeriodId: null,
  setUser: (userId) => set({ userId }),
  setTenantId: (tenantId) => set({ tenantId }),
  setActivePeriodId: (activePeriodId) => set({ activePeriodId }),
  clearSession: () =>
    set({
      userId: null,
      tenantId: null,
      activePeriodId: null,
    }),
}))

// Persiste el store en <dataDir>/tauri-plugin-zustand/session.json.
// autoStart lo registra al cargar el módulo; saveOnChange escribe al instante.
// Solo en cliente: en SSR/prerender no hay window y las APIs de Tauri fallan.
export const sessionTauriHandler =
  typeof window === "undefined"
    ? null
    : createTauriStore("session", useSessionStore, {
        autoStart: true,
        saveOnChange: true,
      })
