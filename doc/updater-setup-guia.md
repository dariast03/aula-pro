# Guía de setup: firmar updates de aula-pro

Checklist accionable para dejar el sistema de actualizaciones funcionando de punta a punta.
Para entender cómo funciona todo, lee [`updater-arquitectura.md`](./updater-arquitectura.md) después.

---

## 1. Generar tu llave de firma (una sola vez)

En PowerShell:

```powershell
bunx tauri signer generate -w "$HOME\.tauri\aula-pro.key"
```

- Te pedirá una **contraseña**. Pon una guárdala en tu password manager (la vas a necesitar siempre).
- Genera dos archivos:

| Archivo                                 | Qué es                               | Dónde va                                                               |
| --------------------------------------- | ------------------------------------ | ---------------------------------------------------------------------- |
| `%USERPROFILE%\.tauri\aula-pro.key`     | **Llave PRIVADA** (firma los builds) | Nunca se compone ni se sube a ningún repo. GitHub secrets y tu backup. |
| `%USERPROFILE%\.tauri\aula-pro.key.pub` | Llave PÚBLICA (verifica las firmas)  | Se pega en `src-tauri/tauri.conf.json`.                                |

> ⚠️ **Backup obligatorio**: si pierdes la `.key` (o la contraseña), ya no podrás publicar
> actualizaciones para nadie que tenga la app instalada. Tendrían que desinstalar y reinstalar.
> Guarda ambos archivos + contraseña en un lugar seguro (password manager, USB cifrada).

Ver el contenido de la pública cuando la necesites:

```powershell
Get-Content "$HOME\.tauri\aula-pro.key.pub"
```

## 2. Pegar la llave pública en tauri.conf.json

Abre `src-tauri/tauri.conf.json` y reemplaza el placeholder:

```jsonc
"plugins": {
  "updater": {
    "pubkey": "<PEGA AQUÍ TODO EL CONTENIDO DE aula-pro.key.pub>",
    ...
  }
}
```

Es un string largo que empieza con `untrusted comment:`. Va todo, comillas del contenido no
incluidas.

## 3. Configurar los secrets en GitHub

El workflow firma en la nube con tu llave privada vía secrets (nunca viaja en el código).

1. Ve a tu repo (privado) → **Settings → Secrets and variables → Actions**.
2. Crea estos dos **repository secrets**:

| Name                                 | Value                                                                                                                       |
| ------------------------------------ | --------------------------------------------------------------------------------------------------------------------------- |
| `TAURI_SIGNING_PRIVATE_KEY`          | Contenido **completo** de `%USERPROFILE%\.tauri\aula-pro.key` (texto plano, incluye las líneas `BEGIN...KEY` / `END...KEY`) |
| `TAURI_SIGNING_PRIVATE_KEY_PASSWORD` | La contraseña que le pusiste a la llave                                                                                     |

Atajo para copiar la privada al portapapeles:

```powershell
Get-Content "$HOME\.tauri\aula-pro.key" -Raw | Set-Clipboard
```

> El repo no tiene remote configurado todavía. Antes de publicar:
>
> ```powershell
> git remote add origin git@github.com:<tu-usuario>/<tu-repo>.git
> git push -u origin master   # o main
> ```

## 4. Probar un build firmado localmente

Con `createUpdaterArtifacts: true`, **todo** `tauri build` exige la llave en variables de entorno
(o falla). En PowerShell:

```powershell
$env:TAURI_SIGNING_PRIVATE_KEY = Get-Content "$HOME\.tauri\aula-pro.key" -Raw
$env:TAURI_SIGNING_PRIVATE_KEY_PASSWORD = "tu-contraseña"

bun tauri build --bundles nsis
```

Salida esperada en `src-tauri\target\release\bundle\nsis\`:

```
aula-pro_0.1.0_x64-setup.exe        ← instalador (también sirve como artifact de update)
aula-pro_0.1.0_x64-setup.exe.sig    ← firma que valida el updater
```

Si sale el error `A public key has been found, but no private key...` es que faltaron las env vars.

## 5. Publicar una versión (el flujo habitual)

1. Sube la versión en **`src-tauri/tauri.conf.json` → `"version"`** (ej: `0.1.0` → `0.1.1`).
   Esa es la versión que compara el updater; package.json/Cargo.toml son cosméticos aquí.
2. Commit y push.
3. Crea el tag y súbelo — esto dispara el workflow:

```powershell
git tag v0.1.1
git push origin v0.1.1
```

4. GitHub → **Actions** → workflow _Release_ → un job de Windows compila **x64** firmado con tus
   secrets y crea un **release draft** con el `-setup.exe`, su `.sig` y el portable `.exe` x64.
5. Revisa el draft en **Releases** y publícalo (botón _Publish_).
6. A los ~60 s (cache del servidor), las apps instaladas detectan la nueva versión al abrirse o
   desde Configuración → "Buscar actualizaciones".

Puedes verificar contra producción sin la app:

```powershell
curl.exe -i "https://aula-pro-update-server.pages.dev/aulapro/stable/windows/x86_64/0.1.0"
```

- `204` = no hay nada más nuevo que esa versión.
- `200` + JSON (`version`, `url`, `signature`) = hay update disponible.

## Checklist resumido

- [ ] `bunx tauri signer generate -w "$HOME\.tauri\aula-pro.key"` (con contraseña)
- [ ] Backup de `.key` + contraseña fuera de esta máquina
- [ ] Contenido de `.key.pub` pegado en `tauri.conf.json` → `plugins.updater.pubkey`
- [ ] Secrets en GitHub: `TAURI_SIGNING_PRIVATE_KEY` y `TAURI_SIGNING_PRIVATE_KEY_PASSWORD`
- [ ] `git remote add origin ...` y push inicial
- [ ] Build local firmado de prueba (paso 4)
- [ ] Primer release real con tag `vX.Y.Z`
