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

| Archivo                                                | Rol                                                                                                                                                                                                                                                                                                                                           |
| ------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src-tauri/tauri.conf.json`                            | `"bundle.createUpdaterArtifacts": true` → el build genera `.msi.sig`. `plugins.updater.pubkey` → llave pública que valida las firmas. `plugins.updater.endpoints` → la URL del servidor Cloudflare con variables `{{target}}/{{arch}}/{{current_version}}`. `windows.installMode: "passive"` → barra de progreso sin interacción al instalar. |
| `src-tauri/src/lib.rs:139`                             | Registra `tauri_plugin_updater`. La dependencia Rust vive en Cargo.toml solo para desktop (`cfg(not(android/ios)))`).                                                                                                                                                                                                                         |
| `src-tauri/capabilities/desktop.json`                  | Permiso `updater:default` (check/download/install).                                                                                                                                                                                                                                                                                           |
| `src/modules/shared/hooks/use-app-updates.ts`          | Lógica pura: `check()` del plugin, estado (`idle/checking/available/downloading/installing/installed`), progreso de bytes, e `install()` que descarga e instala con callbacks de progreso.                                                                                                                                                    |
| `src/modules/shared/components/app-update-watcher.tsx` | Montado en `src/routes/__root.tsx`. A los 3 s de abrir (solo dentro de Tauri, guard con `isTauri()`) busca updates en silencio; si hay uno muestra un toast sonner persistente con botón "Actualizar" y progreso de descarga. Los errores del chequeo automático no molestan (solo log).                                                      |
| Configuración → card "Actualizaciones"                 | Botón manual "Buscar actualizaciones", versión actual, e instalación con % en vivo. Errores aquí sí se muestran.                                                                                                                                                                                                                              |
| `.github/workflows/release.yml`                        | Disparado por tag `v*` o manual (`workflow_dispatch`). Un job de Windows, **x64**, `--bundles nsis`. Firma con los secrets `TAURI_SIGNING_PRIVATE_KEY[_PASSWORD]`, crea release draft con el `-setup.exe` + su `.sig`, y sube el portable `.exe` x64.                                                                                         |

## Piezas fuera de este repo

| Pieza                                              | Rol                                                                                                                                                                                                                                                                                                                             |
| -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Repositorio privado de GitHub**                  | Donde vive este código y donde tauri-action publica los releases con los instaladores.                                                                                                                                                                                                                                          |
| **Secrets del repo**                               | `TAURI_SIGNING_PRIVATE_KEY` + `TAURI_SIGNING_PRIVATE_KEY_PASSWORD`: tu llave privada viaja solo como secret; el runner firma sin exponerla. Ver [`updater-setup-guia.md`](./updater-setup-guia.md).                                                                                                                             |
| **Servidor Cloudflare** (`aula-pro-update-server`) | Proxy dinámico. Recibe `/aulapro/stable/{target}/{arch}/{version}`, consulta el último release con su PAT, matchea el asset `*_x64*-setup.exe` / `_x86*` (también acepta `.msi` legacy) (+ su `.sig`) y responde el JSON del updater con URL de descarga JWT-firmada. Cache de 60 s. Sus secrets: `AULAPRO_TOKEN/_OWNER/_REPO`. |

## Compatibilidad con todos los Windows (incluido Windows 7)

Decisiones tomadas siguiendo la [documentación oficial de instaladores Windows](https://v2.tauri.app/distribute/windows-installer/):

| Decisión                                            | Por qué                                                                                                                                                                                                                                                                                                  |
| --------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `webviewInstallMode: "embedBootstrapper"` (+1.8 MB) | El modo por defecto (`downloadBootstrapper`) descarga el bootstrapper al instalar y **falla en Win7** si TLS 1.2 no está habilitado a nivel sistema. Embebido, el instalador funciona en Win7 según la doc oficial. En Win10/11 el runtime ya viene con el SO y esto es transparente.                    |
| Builds x64 (32 bits en pausa)                       | Un binario nativo no puede servir ambas arquitecturas: serían dos compilaciones. Por ahora solo x64 (equipos 32 bits casi extintos). El matcher del servidor ya tiene lista la regla `_x86*-setup.exe` por si algún día se agrega: bastaría añadir un segundo build con `--target i686-pc-windows-msvc`. |
| NSIS (y no MSI) para updates                        | Decisión de producto: instalador multi-idioma único, instala per-user sin permisos de admin, y la doc lo respalda en Win7. El matcher del servidor acepta `-setup.exe` (regla `windowsNsisRule`) además de `.msi`.                                                                                       |
| Sin ARM64                                           | Hardware casi inexistente y puede ejecutar binarios x64 por emulación; agregarlo requeriría build tools ARM en CI por un caso marginal.                                                                                                                                                                  |
| Sin feature `windows7-compat`                       | Es solo del plugin de notificaciones, que esta app no usa.                                                                                                                                                                                                                                               |

### Limitaciones reales de Windows 7 (no configurables desde el build)

- **WebView2 se congela en la versión 109** en Win7 (Microsoft dejó de actualizarlo). El runtime
  instala la 109 automáticamente ahí; en Win10/11 va siempre al día.
- **TLS 1.2 debe estar habilitado** en el Win7 del usuario para que el updater consulte tu
  servidor HTTPS (Win7 SP1 lo soporta, pero algunas instalaciones viejas lo tienen desactivado
  en registro — se corrige habilitándolo, no es cosa del app).
- **CSS moderno**: Tailwind v4 compila modificadores de opacidad a `color-mix()` (Chromium 111+).
  En un WebView2 109 algunos colores/efectos podrían verse ligeramente distintos. Si algún día
  eso molesta, se evalúa bajar el target CSS o aceptar el trade-off.

## Detalles que importan

- **Por qué NSIS**: instalador único multi-idioma, instalación per-user sin admin, y mejor
  historia en Win7. El matcher del servidor (`platform-matcher.ts`) acepta `*_x64*-setup.exe` y
  `*_x86*-setup.exe` (y `.msi` como fallback). NO se renombran los assets: el nombre estándar de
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

| Síntoma                                                                | Causa probable / fix                                                                                                                                                                |
| ---------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `tauri build` falla: "A public key has been found, but no private key" | Faltan `$env:TAURI_SIGNING_PRIVATE_KEY` / `..._PASSWORD` en esa terminal (ver guía, paso 4).                                                                                        |
| La app nunca encuentra updates                                         | 1) ¿El release está **publicado** y no en draft? 2) ¿Pasaron los ~60 s de cache? 3) Prueba el `curl` de la guía contra producción. 4) ¿El workflow corrió y subió los `-setup.exe`? |
| `curl` devuelve 404 vacío                                              | Producto no registrado en Cloudflare: faltan o están mal nombrados los secrets `AULAPRO_TOKEN/_OWNER/_REPO` del servidor.                                                           |
| `500 Failed to fetch release`                                          | El PAT del servidor expiró o perdió permiso _Contents: read_ sobre el repo.                                                                                                         |
| Error "signature verification failed" al instalar                      | La `pubkey` en tauri.conf.json no corresponde a la privada que firmó el build. Deben ser el par generado en el paso 1 de la guía.                                                   |
| `404 No matching asset found` desde el server                          | El release publicado no tiene un `-setup.exe` x64/x86 con su `.sig` (revisa que el job de Windows terminó bien).                                                                    |
| `401 Invalid download token` al descargar                              | El JWT de 30 min expiró (p. ej. descarga lentísima). Reabrir la app y reintentar.                                                                                                   |
