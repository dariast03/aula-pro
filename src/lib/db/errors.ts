const SQLITE_CODE_HINTS: Record<string, string> = {
  "1": "error genérico de SQL (revisa la consulta o los parámetros)",
  "8": "la base de datos es de solo lectura (permisos del archivo o directorio)",
  "11": "la imagen en disco está corrupta",
  "13": "disco lleno",
  "14": "no se pudo abrir/crear el archivo de la BD (ruta inexistente, sin permisos, o archivo cifrado sin la clave correcta)",
  "15": "el host de la base de datos no coincide con el configurado",
  "23": "acceso bloqueado por otro proceso (archivo bloqueado)",
  "26": "el archivo no es una base de datos válida (¿cifrado sin clave o versión incompatible?)",
}

function collectErrorMessages(err: unknown): string[] {
  const messages: string[] = []
  let current: unknown = err

  while (typeof current === "object" && current !== null && messages.length < 5) {
    const asError = current as { message?: unknown; cause?: unknown }
    if (typeof asError.message === "string" && asError.message.length > 0) {
      if (!messages.includes(asError.message)) {
        messages.push(asError.message)
      }
    }
    current = asError.cause
  }

  return messages
}

export function formatDbError(err: unknown): string {
  const messages = collectErrorMessages(err)

  if (messages.length === 0) {
    try {
      messages.push(typeof err === "string" ? err : JSON.stringify(err))
    } catch {
      messages.push(String(err))
    }
  }

  const raw = messages.join(" ← ")

  const match = raw.match(/:\s*(\d+)\s*$/)
  if (!match) return raw

  const hint = SQLITE_CODE_HINTS[match[1]]
  return hint ? `${raw} → SQLite ${match[1]}: ${hint}` : raw
}
