import { fileURLToPath } from "node:url"

import { defineConfig } from "vitest/config"

/**
 * Config dedicada a tests, separada de vite.config.ts a propósito: los
 * plugins de la app (tanstackStart, nitro) fuerzan el inlining de react y el
 * module runner lo evalúa como ESM rompiendo react CJS ("module is not
 * defined"). Sin plugins, react y @react-pdf se cargan nativos vía node.
 */
export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  test: {
    include: ["src/**/*.test.{ts,tsx}"],
  },
})
