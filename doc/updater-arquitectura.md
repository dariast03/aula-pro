# Cómo funciona el sistema de actualizaciones de aula-pro

Referencia del flujo completo: qué pieza hace qué, en el repo, en GitHub y en Cloudflare.

---

## El flujo en 10 segundos

```
┌──────────────┐  GET /aulapro/stable/windows/x86_64/0.1.0   ┌──────────────────────────┐
│ aula-pro     │ ──────────────────────────────────────────► │ update-server (Cloudflare│
│ (plugin      │ ◄─── 200 {version, url, signature} ──────── │ Pages, repo aparte)      │
│ updater)     │      ó 204 si no hay nada nuevo             │                          │
│              │                                             │ usa un PAT privado para  │
│              │  GET /aulapro/download/<jwt>/file.msi       │ leer los releases del    │
│              │ ──────────────────────────────────────────► │ repo PRIVADO en GitHub   │
│              │ ◄──────── stream del .msi ──────────────────└──────────────────────────┘
│              │
│              │ verifica firma Ed25519 contra pubkey → instala (passive) → reinicia
└──────────────┘
```

Como el repo es **privado**, la app no puede descargar assets de GitHub Releases directamente.
El proxy de Cloudflare guarda el token de GitHub en sus secrets y entrega URLs firmadas (JWT
válido 30 min) para que solo tu app pueda bajar el instalador. Su README está en
`C:\Users\Dante\Developer\aula-pro-update-server`.

## Piezas en este repo

| Archivo | Rol |
|---|---|
| `src-tauri/tauri.conf.json` | `"bundle.createUpdaterArtifacts": true` → el build genera `.msi.sig`. `plugins.updater.pubkey` → llave pública que valida las firmas. `plugins.updater.endpoints` → la URL del servidor Cloudflare con variables `{{target}}/{{arch}}/{{current_version}}`. `windows.installMode: "passive"` → barra de progreso sin interacción al instalar. |
| `src-tauri/src/lib.rs:139` | Registra `tauri_plugin_updater`. La dependencia Rust vive en Cargo.toml solo para desktop (`cfg(not(android/ios)))`). |
| `src-tauri/capabilities/desktop.json` | Permiso `updater:default` (check/download/install). |
| `src/modules/shared/hooks/use-app-updates.ts` | Lógica pura: `check()` del plugin, estado (`idle/checking/available/downloading/installing/installed`), progreso de bytes, e `install()` que descarga e instala con callbacks de progreso. |
| `src/modules/shared/components/app-update-watcher.tsx` | Montado en `src/routes/__root.tsx`. A los 3 s de abrir (solo dentro de Tauri, guard con `isTauri()`) busca updates en silencio; si hay uno muestra un toast sonner persistente con botón "Actualizar" y progreso de descarga. Los errores del chequeo automático no molestan (solo log). |
| Configuración → card "Actualizaciones" | Botón manual "Buscar actualizaciones", versión actual, e instalación con % en vivo. Errores aquí sí se muestran. |
| `.github/workflows/release.yml` | Disparado por tag `v*` o manual (`workflow_dispatch`). Solo Windows. Firma con los secrets `TAURI_SIGNING_PRIVATE_KEY[_PASSWORD]`, buildea `--bundles msi` vía tauri-action, crea release draft con `.msi` + `.sig` + portable `.exe`. |

## Piezas fuera de este repo

| Pieza | Rol |
|---|---|
| **Repositorio privado de GitHub** | Donde vive este código y donde tauri-action publica los releases con los instaladores. |
| **Secrets del repo** | `TAURI_SIGNING_PRIVATE_KEY` + `TAURI_SIGNING_PRIVATE_KEY_PASSWORD`: tu llave privada viaja solo como secret; el runner firma sin exponerla. Ver [`updater-setup-guia.md`](./updater-setup-guia.md). |
| **Servidor Cloudflare** (`aula-pro-update-server`) | Proxy dinámico. Recibe `/aulapro/stable/{target}/{arch}/{version}`, consulta el último release con su PAT, matchea el asset `*_x64*.msi` (+ su `.sig`) y responde el JSON del updater con URL de descarga JWT-firmada. Cache de 60 s. Sus secrets: `AULAPRO_TOKEN/_OWNER/_REPO`. |

## Detalles que importan

- **Por qué MSI y no NSIS**: el matcher del servidor solo acepta `_x64*.msi` en Windows
  (`platform-matcher.ts`). El workflow buildea `--bundles msi` y NO se renombran los assets
  (el nombre estándar de tauri-action es lo que espera el servidor).
- **Sin latest.json**: ese JSON estático es para endpoints tipo GitHub Releases públicos. Aquí el
  servidor genera la respuesta dinámicamente, por eso `includeUpdaterJson: false`.
- **En Windows la app se cierra sola al instalar**: limitación documentada de los instaladores;
  el MSI corre en modo passive y relanza la app al terminar. Por eso no usamos plugin-process.
- **Versionado**: la fuente de verdad es `"version"` en `tauri.conf.json`. El server responde
  `204` si la versión instalada ya es la última (comparación semver).
- **Rotar canal beta**: el segmento `stable` de la endpoint es el channel; un build beta apuntaría
  a `/aulapro/beta/...` y buscaría assets prefijados `BETA.*` en el release.

## Troubleshooting

| Síntoma | Causa probable / fix |
|---|---|
| `tauri build` falla: "A public key has been found, but no private key" | Faltan `$env:TAURI_SIGNING_PRIVATE_KEY` / `..._PASSWORD` en esa terminal (ver guía, paso 4). |
| La app nunca encuentra updates | 1) ¿El release está **publicado** y no en draft? 2) ¿Pasaron los ~60 s de cache? 3) Prueba el `curl` de la guía contra producción. 4) ¿El workflow corrió y subió el `.msi` x64? |
| `curl` devuelve 404 vacío | Producto no registrado en Cloudflare: faltan o están mal nombrados los secrets `AULAPRO_TOKEN/_OWNER/_REPO` del servidor. |
| `500 Failed to fetch release` | El PAT del servidor expiró o perdió permiso *Contents: read* sobre el repo. |
| Error "signature verification failed" al instalar | La `pubkey` en tauri.conf.json no corresponde a la privada que firmó el build. Deben ser el par generado en el paso 1 de la guía. |
| `404 No matching asset found` desde el server | El release publicado no tiene un `.msi` x64 (revisa que el job de Windows terminó bien). |
| `401 Invalid download token` al descargar | El JWT de 30 min expiró (p. ej. descarga lentísima). Reabrir la app y reintentar. |
