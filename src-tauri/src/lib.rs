use std::path::PathBuf;

use tauri::{Manager, webview::PageLoadEvent};
use tauri_plugin_log::{Target, TargetKind};
use tauri_plugin_opener::OpenerExt;
// Learn more about Tauri commands at https://tauri.app/develop/calling-rust/
#[tauri::command]
fn greet(name: &str) -> String {
    format!("Hello, {}! You've been greeted from Rust!", name)
}

const APP_IDENTIFIER: &str = "com.dariast.aula.pro";
const LOCAL_DB_FILE: &str = "aula-pro.db";

fn database_base_path() -> PathBuf {
    let path = dirs::data_dir()
        .map(|dir| dir.join(APP_IDENTIFIER))
        .unwrap_or_else(|| std::env::current_dir().unwrap_or_else(|_| PathBuf::from(".")));

    if let Err(err) = std::fs::create_dir_all(&path) {
        eprintln!(
            "libsql: no se pudo crear el directorio de bases de datos {} ({err})",
            path.display()
        );
    }

    path
}

fn cleanup_legacy_databases(base: &PathBuf) {
    for name in [
        "turso-demo.db",
        "turso-demo.db-wal",
        "turso-demo.db-shm",
        "turso-demo.db-info",
    ] {
        let path = base.join(name);
        if let Err(err) = std::fs::remove_file(&path) {
            if err.kind() != std::io::ErrorKind::NotFound {
                eprintln!("libsql: no se pudo eliminar {name} ({err})");
            }
        }
    }
}

#[cfg(windows)]
fn machine_id() -> Option<String> {
    use winreg::RegKey;
    use winreg::enums::HKEY_LOCAL_MACHINE;

    RegKey::predef(HKEY_LOCAL_MACHINE)
        .open_subkey("SOFTWARE\\Microsoft\\Cryptography")
        .and_then(|key| key.get_value::<String, _>("MachineGuid"))
        .ok()
}

#[cfg(not(windows))]
fn machine_id() -> Option<String> {
    dirs::home_dir().and_then(|p| p.file_name().map(|n| n.to_string_lossy().into_owned()))
}

#[tauri::command]
fn vault_password() -> String {
    let id = machine_id().unwrap_or_else(|| "sin-id-de-maquina".into());
    format!("aula-pro::{id}::vault")
}

#[tauri::command]
fn backup_local_db() -> Result<(), String> {
    let base = database_base_path();
    let source = base.join(LOCAL_DB_FILE);
    if !source.exists() {
        return Ok(());
    }
    let target = base.join("aula-pro.backup.db");
    std::fs::copy(&source, &target)
        .map(|_| ())
        .map_err(|err| format!("backup falló: {err}"))
}

#[tauri::command]
fn remove_local_db_files() -> Result<(), String> {
    let base = database_base_path();
    for name in [
        LOCAL_DB_FILE,
        "aula-pro.db-wal",
        "aula-pro.db-shm",
        "aula-pro.db-info",
    ] {
        let path = base.join(name);
        if let Err(err) = std::fs::remove_file(&path) {
            if err.kind() != std::io::ErrorKind::NotFound {
                return Err(format!("no se pudo eliminar {name}: {err}"));
            }
        }
    }
    Ok(())
}

#[derive(serde::Serialize)]
struct DbFileInfo {
    path: String,
    exists: bool,
    size_bytes: u64,
    wal_size_bytes: Option<u64>,
    shm_size_bytes: Option<u64>,
}

#[tauri::command]
fn db_file_info() -> Result<DbFileInfo, String> {
    let base = database_base_path();
    let main = base.join(LOCAL_DB_FILE);

    fn file_len(path: &std::path::Path) -> Option<u64> {
        std::fs::metadata(path).ok().map(|meta| meta.len())
    }

    Ok(DbFileInfo {
        path: main.display().to_string(),
        exists: main.exists(),
        size_bytes: file_len(&main).unwrap_or(0),
        wal_size_bytes: file_len(&base.join(format!("{LOCAL_DB_FILE}-wal"))),
        shm_size_bytes: file_len(&base.join(format!("{LOCAL_DB_FILE}-shm"))),
    })
}

fn external_navigation_plugin<R: tauri::Runtime>() -> tauri::plugin::TauriPlugin<R> {
    tauri::plugin::Builder::<R>::new("external-navigation")
        .on_navigation(|webview, url| {
            let is_internal_host = matches!(
                url.host_str(),
                Some("localhost") | Some("127.0.0.1") | Some("tauri.localhost") | Some("::1")
            );

            let is_internal = url.scheme() == "tauri" || is_internal_host;

            if is_internal {
                return true;
            }

            let is_external_link = matches!(url.scheme(), "http" | "https" | "mailto" | "tel");

            if is_external_link {
                log::info!("opening external link in system browser: {}", url);
                let _ = webview.opener().open_url(url.as_str(), None::<&str>);
                return false;
            }

            true
        })
        .build()
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let db_base = database_base_path();
    cleanup_legacy_databases(&db_base);
    eprintln!("libsql base_path: {}", db_base.display());

    tauri::Builder::default()
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(
            tauri_plugin_libsql::init_with_config(tauri_plugin_libsql::Config {
                base_path: Some(db_base),
                encryption: None,
            }),
        )
        .plugin(
            tauri_plugin_log::Builder::new()
                .targets([
                    Target::new(TargetKind::Stdout),
                    Target::new(TargetKind::LogDir { file_name: None }),
                    Target::new(TargetKind::Webview),
                ])
                .build(),
        )
        .plugin(tauri_plugin_opener::init())
        .plugin(external_navigation_plugin())
        .setup(|app| {
            let salt_path = app
                .path()
                .app_local_data_dir()?
                .join("stronghold-salt.txt");
            app.handle().plugin(
                tauri_plugin_stronghold::Builder::with_argon2(&salt_path).build(),
            )?;
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            greet,
            vault_password,
            backup_local_db,
            remove_local_db_files,
            db_file_info
        ])
        .on_page_load(|webview, payload| {
            if webview.label() == "main" && matches!(payload.event(), PageLoadEvent::Finished) {
                log::info!("main webview finished loading");
                let _ = webview.window().show();
            }
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
