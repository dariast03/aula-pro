---
name: hucre
description: Read and write spreadsheets with the hucre library — XLSX, CSV, ODS, JSON, NDJSON, XML. Covers the tree-shakeable subpath imports ("hucre/xlsx", "hucre/csv"), the core read/write/parse patterns, and the Tauri integration (dialog open/save + plugin-fs). Use whenever the user asks to import, export, generate, download, parse, or round-trip Excel/XLSX or CSV data in this app, or mentions loading/editing a spreadsheet. Full API reference lives in node_modules/hucre/README.md — consult it for anything beyond the patterns below; do NOT invent API from memory.
---

# hucre

Zero-dependency spreadsheet engine (TypeScript, ESM). Import only what you need — each format is a subpath, so importing `hucre/xlsx` doesn't pull in CSV/ODS.

## Entry points

- `hucre/xlsx` — `readXlsx`, `writeXlsx` (also `readXlsxValues`, `writeXlsxSheet` and more)
- `hucre/csv` — `parseCsv`, `parseCsvObjects`, `writeCsv`, `writeCsvObjects`, `detectDelimiter`, `stripBom`, `fetchCsv`
- `hucre/ods` — `readOds`, `writeOds`
- `hucre/json` — `parseJson`, `writeNdjson`

Always import from the subpath, never from the bare `hucre` package root.

## Read XLSX

`readXlsx` takes a `Uint8Array` (not a file path) and returns a workbook with `sheets` (each has `name`, `rows: CellValue[][]`, and optionally `merges`, `metadata`):

```ts
import { readXlsx } from "hucre/xlsx"

const wb = await readXlsx(fileData) // fileData: Uint8Array
const sheet = wb.sheets[0]
const header = sheet.rows[0]      // CellValue[]
const data = sheet.rows.slice(1)  // rows below the header
```

Options: `{ sheets: [0, "Name"], readStyles: true, dateSystem: "auto" }` to filter sheets or parse styling.

## Write XLSX

`writeXlsx` returns a `Uint8Array` buffer — you persist it yourself:

```ts
import { writeXlsx } from "hucre/xlsx"

const buffer = await writeXlsx({
  sheets: [
    {
      name: "Calificaciones",
      columns: [
        { header: "ID", key: "id", width: 6 },
        { header: "Nombre", key: "nombre", width: 25 },
        { header: "Promedio", key: "promedio", width: 12, numFmt: "0.0" },
      ],
      data: [
        { id: 1, nombre: "Ana García", promedio: 8.9 },
      ],
    },
  ],
})
```

`columns` defines the sheet layout (`header` text, `key` picks the value from each `data` object, optional `width` and `numFmt`); `data` is an array of plain objects. Extra options per sheet: `freezePane`, `autoFilter`.

## Read / write CSV

Object-level API matches the XLSX one:

```ts
import { parseCsvObjects, writeCsvObjects } from "hucre/csv"

const result = parseCsvObjects(text, { header: true }) // result.data: Record<string, string>[]
const csv = writeCsvObjects(rows, { headers: ["id", "nombre", "promedio"] })
```

For raw row/column form use `parseCsv` / `writeCsv`. Use `detectDelimiter(text)` when the separator is unknown.

## Tauri integration (this app)

hucre deals in bytes, Tauri handles the filesystem. Pattern used in this codebase:

- **Export**: build the buffer → `save({ defaultPath, filters: [{ name: "Excel", extensions: ["xlsx"] }] })` from `@tauri-apps/plugin-dialog` → `writeFile(filePath, buffer)` from `@tauri-apps/plugin-fs`.
- **Import**: `open({ multiple: false, filters })` → `readFile(filePath)` → `new Uint8Array(await readFile(filePath))` → `readXlsx(...)`.

Live reference: `src/routes/calificaciones.tsx` (export/import XLSX + CSV with `hucre`, `plugin-dialog`, `plugin-fs`). Note: when that route is migrated into `src/modules/calificaciones/`, move the example along with it.

## When in doubt

Read `node_modules/hucre/README.md` for the complete API (streaming, schema validation, styles, ODS round-trip limits). The package also ships `node_modules/hucre/docs/PARITY.md` for format compatibility caveats — worth a glance before promising a feature like cell styling or conditional formatting.