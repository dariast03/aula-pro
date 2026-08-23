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

export function formatDbError(err: unknown): string {
  const raw =
    err instanceof Error ? err.message : typeof err === "string" ? err : JSON.stringify(err)

  const match = raw.match(/:\s*(\d+)\s*$/)
  if (!match) return raw

  const hint = SQLITE_CODE_HINTS[match[1]]
  return hint ? `${raw} → SQLite ${match[1]}: ${hint}` : raw
}
