mod ai;
mod assistant;
mod catalog;
mod discovery;
mod error;
mod flows;
mod ide;
mod launcher;
mod models;
mod platform;
mod policy;
mod security;
mod storage;
mod terminal;
mod tools;
mod tray;
mod vpn;
mod youtube;

use std::path::PathBuf;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Arc, Mutex};
use std::time::{SystemTime, UNIX_EPOCH};

use sysinfo::{Pid, ProcessesToUpdate, System};
use tauri::{AppHandle, Emitter, Manager, State, WindowEvent};
use tauri_plugin_global_shortcut::{GlobalShortcutExt, ShortcutState};

use crate::models::{
    AddAppPayload, AiAssistantReply, AiChatMessage, AppEntry, AppGroup, AppSettings,
    BootShellStatus, ConfigExport, DesktopOrganizeResult, DesktopSummary, PolicyMode, PolicyStatus,
    ProcessInfo, QuickNote, SystemStats, UpdateAppPayload, YoutubeState,
};
use crate::platform::{create_platform_provider, PlatformProvider};
use crate::policy::PolicyEngine;
use crate::storage::Storage;
use crate::youtube::YoutubeController;

struct AppState {
    storage: Mutex<Storage>,
    platform: Box<dyn PlatformProvider>,
    policy: Arc<PolicyEngine>,
    youtube: YoutubeController,
    minimize_to_tray: AtomicBool,
    active_hotkey: Mutex<String>,
    app_data_dir: PathBuf,
    sys: Mutex<System>,
}

#[tauri::command]
fn list_apps(state: State<'_, AppState>) -> Result<Vec<AppEntry>, String> {
    state
        .storage
        .lock()
        .unwrap()
        .list_apps()
        .map_err(|e| e.to_string())
}

#[tauri::command]
fn list_groups(state: State<'_, AppState>) -> Result<Vec<AppGroup>, String> {
    state
        .storage
        .lock()
        .unwrap()
        .list_groups()
        .map_err(|e| e.to_string())
}

#[tauri::command]
fn discover_apps(state: State<'_, AppState>) -> Result<Vec<AppEntry>, String> {
    let discovered = discovery::scan_applications(state.platform.as_ref()).map_err(|e| e.to_string())?;
    let mut storage = state.storage.lock().unwrap();
    storage
        .upsert_discovered_apps(&discovered)
        .map_err(|e| e.to_string())?;
    storage.list_apps().map_err(|e| e.to_string())
}

#[tauri::command]
fn launch_app(app_id: String, state: State<'_, AppState>) -> Result<(), String> {
    let now = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_secs() as i64)
        .unwrap_or(0);

    let app = state
        .storage
        .lock()
        .unwrap()
        .record_launch(&app_id, now)
        .map_err(|e| e.to_string())?
        .ok_or_else(|| format!("Application not found: {app_id}"))?;

    if app.executable_path.starts_with("http://") || app.executable_path.starts_with("https://") {
        let custom = state
            .storage
            .lock()
            .unwrap()
            .load_settings()
            .ok()
            .and_then(|s| s.custom_brave_path);
        return state
            .platform
            .open_url_in_brave(&app.executable_path, custom.as_deref())
            .map_err(|e| e.to_string());
    }

    launcher::launch_app_by_path(
        state.platform.as_ref(),
        &app.executable_path,
        app.arguments.as_deref(),
    )
    .map(|_| ())
    .map_err(|e| e.to_string())
}

#[tauri::command]
fn launch_app_admin(app_id: String, state: State<'_, AppState>) -> Result<(), String> {
    let now = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_secs() as i64)
        .unwrap_or(0);

    let app = state
        .storage
        .lock()
        .unwrap()
        .record_launch(&app_id, now)
        .map_err(|e| e.to_string())?
        .ok_or_else(|| format!("Application not found: {app_id}"))?;

    let args: Vec<String> = app
        .arguments
        .as_deref()
        .map(|raw| raw.split_whitespace().map(str::to_string).collect())
        .unwrap_or_default();

    state
        .platform
        .launch_executable_admin(&app.executable_path, &args)
        .map_err(|e| e.to_string())
}

#[tauri::command]
fn run_system_action(action: String, state: State<'_, AppState>) -> Result<(), String> {
    state
        .platform
        .run_system_action(&action)
        .map_err(|e| e.to_string())
}

#[tauri::command]
fn get_boot_shell_status(state: State<'_, AppState>) -> BootShellStatus {
    state.platform.get_boot_shell_status(&state.app_data_dir)
}

#[tauri::command]
fn set_boot_shell(enabled: bool, state: State<'_, AppState>) -> Result<BootShellStatus, String> {
    state
        .platform
        .set_boot_shell(enabled, &state.app_data_dir)
        .map_err(|e| e.to_string())
}

#[tauri::command]
fn open_path_in_explorer(path: Option<String>, state: State<'_, AppState>) -> Result<(), String> {
    state
        .platform
        .open_path_or_explorer(path.as_deref())
        .map_err(|e| e.to_string())
}

#[tauri::command]
fn get_system_stats(state: State<'_, AppState>) -> SystemStats {
    let mut sys = state.sys.lock().unwrap();
    sys.refresh_cpu_usage();
    sys.refresh_memory();
    let cpu_percent = sys.global_cpu_usage();
    let gb = 1024.0 * 1024.0 * 1024.0;
    let memory_used_gb = (sys.used_memory() as f64) / gb;
    let memory_total_gb = (sys.total_memory() as f64) / gb;
    SystemStats {
        cpu_percent,
        memory_used_gb,
        memory_total_gb,
    }
}

#[tauri::command]
fn get_policy_status(state: State<'_, AppState>) -> PolicyStatus {
    state.policy.status(state.platform.as_ref())
}

#[tauri::command]
fn set_policy_mode(mode: PolicyMode, state: State<'_, AppState>) -> Result<PolicyStatus, String> {
    let prev_mode = state.policy.status(state.platform.as_ref()).mode;
    if mode == PolicyMode::Strict && prev_mode != PolicyMode::Strict {
        let blocked = state.policy.blocked_processes_snapshot();
        state
            .platform
            .apply_strict_ifeo(&blocked, &state.app_data_dir)
            .map_err(|e| e.to_string())?;
    } else if prev_mode == PolicyMode::Strict && mode != PolicyMode::Strict {
        state
            .platform
            .rollback_strict_ifeo(&state.app_data_dir)
            .map_err(|e| e.to_string())?;
    }

    state.policy.set_mode(mode)?;
    let storage = state.storage.lock().unwrap();
    let mut settings = storage.load_settings().map_err(|e| e.to_string())?;
    settings.policy_mode = mode;
    storage.save_settings(&settings).map_err(|e| e.to_string())?;
    Ok(state.policy.status(state.platform.as_ref()))
}

#[tauri::command]
fn open_youtube_player(url: Option<String>, state: State<'_, AppState>) -> Result<YoutubeState, String> {
    state.youtube.open(state.platform.as_ref(), url.as_deref())
}

#[tauri::command]
fn get_youtube_state(state: State<'_, AppState>) -> YoutubeState {
    state.youtube.state()
}

#[tauri::command]
fn get_settings(state: State<'_, AppState>) -> Result<AppSettings, String> {
    state
        .storage
        .lock()
        .unwrap()
        .load_settings()
        .map_err(|e| e.to_string())
}

#[tauri::command]
fn update_settings(
    app: AppHandle,
    settings: AppSettings,
    state: State<'_, AppState>,
) -> Result<AppSettings, String> {
    state
        .storage
        .lock()
        .unwrap()
        .save_settings(&settings)
        .map_err(|e| e.to_string())?;

    let _ = state.policy.set_mode(settings.policy_mode);
    state
        .policy
        .set_blocked_processes(settings.blocked_browsers.clone());
    state
        .policy
        .set_custom_brave_path(settings.custom_brave_path.clone());

    state.youtube.configure(
        settings.youtube_profile_path.clone(),
        settings.youtube_shields,
        settings.youtube_width,
        settings.youtube_height,
        settings.custom_brave_path.clone(),
    );

    state
        .minimize_to_tray
        .store(settings.minimize_to_tray, Ordering::Relaxed);
    let _ = state
        .platform
        .set_launch_on_startup(settings.launch_on_startup);

    let mut current_hotkey = state.active_hotkey.lock().unwrap();
    if *current_hotkey != settings.hotkey {
        let _ = app.global_shortcut().unregister_all();
        if register_toggle_shortcut(&app, &settings.hotkey).is_ok() {
            *current_hotkey = settings.hotkey.clone();
        }
    }

    Ok(settings)
}

#[tauri::command]
fn create_group(name: String, state: State<'_, AppState>) -> Result<AppGroup, String> {
    state
        .storage
        .lock()
        .unwrap()
        .create_group(&name)
        .map_err(|e| e.to_string())
}

#[tauri::command]
fn rename_group(id: String, name: String, state: State<'_, AppState>) -> Result<(), String> {
    state
        .storage
        .lock()
        .unwrap()
        .rename_group(&id, &name)
        .map_err(|e| e.to_string())
}

#[tauri::command]
fn delete_group(id: String, state: State<'_, AppState>) -> Result<(), String> {
    state
        .storage
        .lock()
        .unwrap()
        .delete_group(&id)
        .map_err(|e| e.to_string())
}

#[tauri::command]
fn add_manual_app(payload: AddAppPayload, state: State<'_, AppState>) -> Result<AppEntry, String> {
    let mut created = state
        .storage
        .lock()
        .unwrap()
        .add_manual_app(payload)
        .map_err(|e| e.to_string())?;

    if created.icon_data_url.is_none() {
        let extracted = state
            .platform
            .extract_icons_batch(std::slice::from_ref(&created.executable_path));
        if let Some((_, data_url)) = extracted.into_iter().next() {
            let _ = state
                .storage
                .lock()
                .unwrap()
                .set_app_icon(&created.id, &data_url);
            created.icon_data_url = Some(data_url);
        }
    }
    Ok(created)
}

#[tauri::command]
fn update_app(payload: UpdateAppPayload, state: State<'_, AppState>) -> Result<AppEntry, String> {
    state
        .storage
        .lock()
        .unwrap()
        .update_app(payload)
        .map_err(|e| e.to_string())
}

#[tauri::command]
fn delete_app(app_id: String, state: State<'_, AppState>) -> Result<(), String> {
    state
        .storage
        .lock()
        .unwrap()
        .delete_app(&app_id)
        .map_err(|e| e.to_string())
}

#[tauri::command]
fn extract_missing_icons(state: State<'_, AppState>) -> Result<Vec<AppEntry>, String> {
    let missing: Vec<(String, String)> = {
        let storage = state.storage.lock().unwrap();
        storage
            .list_apps()
            .map_err(|e| e.to_string())?
            .into_iter()
            .filter(|a| a.icon_data_url.is_none() && !a.hidden)
            .map(|a| (a.id, a.executable_path))
            .collect()
    };

    if !missing.is_empty() {
        let paths: Vec<String> = missing.iter().map(|(_, p)| p.clone()).collect();
        let extracted = state.platform.extract_icons_batch(&paths);
        let storage = state.storage.lock().unwrap();
        for (exe_path, data_url) in extracted {
            for (id, p) in &missing {
                if p.eq_ignore_ascii_case(&exe_path) {
                    let _ = storage.set_app_icon(id, &data_url);
                }
            }
        }
    }

    state
        .storage
        .lock()
        .unwrap()
        .list_apps()
        .map_err(|e| e.to_string())
}

#[tauri::command]
fn reveal_in_explorer(path: String, state: State<'_, AppState>) -> Result<(), String> {
    state
        .platform
        .reveal_in_explorer(&path)
        .map_err(|e| e.to_string())
}

#[tauri::command]
fn set_brave_as_default(state: State<'_, AppState>) -> Result<(), String> {
    state
        .platform
        .set_brave_as_default_prompt()
        .map_err(|e| e.to_string())
}

#[tauri::command]
fn open_url_in_brave(url: String, state: State<'_, AppState>) -> Result<(), String> {
    let custom = state
        .storage
        .lock()
        .unwrap()
        .load_settings()
        .ok()
        .and_then(|s| s.custom_brave_path);
    state
        .platform
        .open_url_in_brave(&url, custom.as_deref())
        .map_err(|e| e.to_string())
}

#[tauri::command]
fn pause_policy(state: State<'_, AppState>) -> Result<PolicyStatus, String> {
    let prev_mode = state.policy.status(state.platform.as_ref()).mode;
    if prev_mode == PolicyMode::Strict {
        let _ = state.platform.rollback_strict_ifeo(&state.app_data_dir);
    }
    state.policy.pause_policy();
    let storage = state.storage.lock().unwrap();
    let mut settings = storage.load_settings().map_err(|e| e.to_string())?;
    settings.policy_mode = PolicyMode::Soft;
    storage.save_settings(&settings).map_err(|e| e.to_string())?;
    Ok(state.policy.status(state.platform.as_ref()))
}

#[tauri::command]
fn rollback_strict_policy(state: State<'_, AppState>) -> Result<PolicyStatus, String> {
    state
        .platform
        .rollback_strict_ifeo(&state.app_data_dir)
        .map_err(|e| e.to_string())?;
    state.policy.set_mode(PolicyMode::Guard)?;
    let storage = state.storage.lock().unwrap();
    let mut settings = storage.load_settings().map_err(|e| e.to_string())?;
    settings.policy_mode = PolicyMode::Guard;
    storage.save_settings(&settings).map_err(|e| e.to_string())?;
    Ok(state.policy.status(state.platform.as_ref()))
}

#[tauri::command]
fn list_notes(state: State<'_, AppState>) -> Result<Vec<QuickNote>, String> {
    state
        .storage
        .lock()
        .unwrap()
        .list_notes()
        .map_err(|e| e.to_string())
}

#[tauri::command]
fn save_note(
    id: Option<String>,
    content: String,
    state: State<'_, AppState>,
) -> Result<QuickNote, String> {
    state
        .storage
        .lock()
        .unwrap()
        .save_note(id, &content)
        .map_err(|e| e.to_string())
}

#[tauri::command]
fn toggle_pin_note(id: String, state: State<'_, AppState>) -> Result<(), String> {
    state
        .storage
        .lock()
        .unwrap()
        .toggle_pin_note(&id)
        .map_err(|e| e.to_string())
}

#[tauri::command]
fn delete_note(id: String, state: State<'_, AppState>) -> Result<(), String> {
    state
        .storage
        .lock()
        .unwrap()
        .delete_note(&id)
        .map_err(|e| e.to_string())
}

#[tauri::command]
fn list_processes(state: State<'_, AppState>) -> Vec<ProcessInfo> {
    let mut sys = state.sys.lock().unwrap();
    sys.refresh_processes(ProcessesToUpdate::All, true);
    let mut procs: Vec<ProcessInfo> = sys
        .processes()
        .iter()
        .map(|(pid, proc_info)| ProcessInfo {
            pid: pid.as_u32(),
            name: proc_info.name().to_string_lossy().to_string(),
            memory_mb: (proc_info.memory() as f64) / (1024.0 * 1024.0),
            cpu_percent: proc_info.cpu_usage(),
        })
        .collect();
    procs.sort_by(|a, b| {
        b.memory_mb
            .partial_cmp(&a.memory_mb)
            .unwrap_or(std::cmp::Ordering::Equal)
    });
    procs.truncate(60);
    procs
}

#[tauri::command]
fn kill_process(pid: u32, state: State<'_, AppState>) -> Result<(), String> {
    let mut sys = state.sys.lock().unwrap();
    sys.refresh_processes(ProcessesToUpdate::All, true);
    let target = Pid::from_u32(pid);
    if let Some(proc_info) = sys.process(target) {
        if proc_info.kill() {
            return Ok(());
        }
        return Err(format!("Failed to terminate process {pid} (may require administrator elevation)."));
    }
    Err(format!("Process {pid} is no longer running."))
}

#[tauri::command]
fn close_youtube_player(state: State<'_, AppState>) -> YoutubeState {
    state.youtube.close()
}

#[tauri::command]
fn scan_desktop(state: State<'_, AppState>) -> Result<DesktopSummary, String> {
    assistant::scan_desktop(&state.app_data_dir)
}

#[tauri::command]
fn organize_desktop(
    dry_run: bool,
    keep_shortcuts: bool,
    state: State<'_, AppState>,
) -> Result<DesktopOrganizeResult, String> {
    assistant::organize_desktop(&state.app_data_dir, dry_run, keep_shortcuts)
}

#[tauri::command]
fn undo_desktop_organize(state: State<'_, AppState>) -> Result<usize, String> {
    assistant::undo_desktop_organize(&state.app_data_dir)
}

#[tauri::command]
fn archive_old_desktop_files(
    days: u64,
    dry_run: bool,
    state: State<'_, AppState>,
) -> Result<DesktopOrganizeResult, String> {
    assistant::archive_old_desktop_files(&state.app_data_dir, days, dry_run)
}

#[tauri::command]
fn clean_empty_desktop_folders() -> Result<usize, String> {
    assistant::clean_empty_desktop_folders()
}

#[tauri::command]
fn create_desktop_folder(name: String) -> Result<String, String> {
    assistant::create_desktop_folder(&name)
}

#[tauri::command]
fn trash_desktop_item(path: String) -> Result<(), String> {
    assistant::trash_desktop_item(&path)
}

#[tauri::command]
fn ask_ai_helper(
    prompt: String,
    history: Option<Vec<AiChatMessage>>,
    state: State<'_, AppState>,
) -> Result<AiAssistantReply, String> {
    let (settings, apps, groups) = {
        let storage = state.storage.lock().unwrap();
        let settings = storage.load_settings().map_err(|e| e.to_string())?;
        let apps = storage.list_apps().map_err(|e| e.to_string())?;
        let groups = storage.list_groups().map_err(|e| e.to_string())?;
        (settings, apps, groups)
    };
    let desktop = assistant::scan_desktop(&state.app_data_dir)?;
    let (stats, processes) = {
        let mut sys = state.sys.lock().unwrap();
        sys.refresh_cpu_usage();
        sys.refresh_memory();
        sys.refresh_processes(ProcessesToUpdate::All, true);
        let gb = 1024.0 * 1024.0 * 1024.0;
        let stats = SystemStats {
            cpu_percent: sys.global_cpu_usage(),
            memory_used_gb: (sys.used_memory() as f64) / gb,
            memory_total_gb: (sys.total_memory() as f64) / gb,
        };
        let mut procs: Vec<ProcessInfo> = sys
            .processes()
            .iter()
            .map(|(pid, proc_info)| ProcessInfo {
                pid: pid.as_u32(),
                name: proc_info.name().to_string_lossy().to_string(),
                memory_mb: (proc_info.memory() as f64) / (1024.0 * 1024.0),
                cpu_percent: proc_info.cpu_usage(),
            })
            .collect();
        procs.sort_by(|a, b| {
            b.memory_mb
                .partial_cmp(&a.memory_mb)
                .unwrap_or(std::cmp::Ordering::Equal)
        });
        procs.truncate(20);
        (stats, procs)
    };
    Ok(assistant::run_ai_helper(
        &prompt,
        &history.unwrap_or_default(),
        &settings,
        &apps,
        &groups,
        &desktop,
        &processes,
        &stats,
        &state.app_data_dir,
    ))
}

#[tauri::command]
fn export_config(state: State<'_, AppState>) -> Result<ConfigExport, String> {
    state
        .storage
        .lock()
        .unwrap()
        .export_config()
        .map_err(|e| e.to_string())
}

#[tauri::command]
fn import_config(config: ConfigExport, state: State<'_, AppState>) -> Result<(), String> {
    state
        .storage
        .lock()
        .unwrap()
        .import_config(config)
        .map_err(|e| e.to_string())
}

fn register_toggle_shortcut(app: &AppHandle, hotkey: &str) -> Result<(), String> {
    let trimmed = hotkey.trim();
    if trimmed.is_empty() {
        return Ok(());
    }
    app.global_shortcut()
        .on_shortcut(trimmed, |app_handle, _shortcut, event| {
            if event.state() == ShortcutState::Pressed {
                if let Some(window) = app_handle.get_webview_window("main") {
                    let visible = window.is_visible().unwrap_or(false);
                    let focused = window.is_focused().unwrap_or(false);
                    if visible && focused {
                        let _ = window.hide();
                    } else {
                        let _ = window.show();
                        let _ = window.unminimize();
                        let _ = window.set_focus();
                        let _ = app_handle.emit("launcher://focus-search", ());
                    }
                }
            }
        })
        .map_err(|e| format!("Failed to register hotkey '{trimmed}': {e}"))
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| {
            if let Some(window) = app.get_webview_window("main") {
                let _ = window.show();
                let _ = window.set_focus();
            }
        }))
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_global_shortcut::Builder::new().build())
        .setup(|app| {
            let app_data = app
                .path()
                .app_data_dir()
                .expect("failed to resolve app data dir");
            let db_path = app_data.join("intrepid.db");
            let storage = Storage::open(&db_path).expect("failed to open sqlite storage");
            let mut settings = storage.load_settings().unwrap_or_default();

            let yt_profile = if settings.youtube_profile_path.is_empty() {
                let default_yt = app_data.join("youtube-brave-profile");
                settings.youtube_profile_path = default_yt.to_string_lossy().to_string();
                let _ = storage.save_settings(&settings);
                default_yt
            } else {
                std::path::PathBuf::from(&settings.youtube_profile_path)
            };

            let policy = Arc::new(PolicyEngine::new(
                settings.policy_mode,
                settings.blocked_browsers.clone(),
                settings.custom_brave_path.clone(),
            ));
            policy.start_watcher_loop();

            let youtube = YoutubeController::new(
                yt_profile,
                settings.youtube_shields,
                settings.youtube_width,
                settings.youtube_height,
                settings.custom_brave_path.clone(),
            );

            let _ = register_toggle_shortcut(app.handle(), &settings.hotkey);

            if settings.auto_organize_desktop {
                let _ = assistant::organize_desktop(&app_data, false, true);
            }

            app.manage(AppState {
                storage: Mutex::new(storage),
                platform: create_platform_provider(),
                policy,
                youtube,
                minimize_to_tray: AtomicBool::new(settings.minimize_to_tray),
                active_hotkey: Mutex::new(settings.hotkey.clone()),
                app_data_dir: app_data,
                sys: Mutex::new(System::new_all()),
            });

            tray::setup_tray(app.handle())?;
            Ok(())
        })
        .on_window_event(|window, event| {
            if let WindowEvent::CloseRequested { api, .. } = event {
                let state = window.state::<AppState>();
                if state.minimize_to_tray.load(Ordering::Relaxed) {
                    api.prevent_close();
                    let _ = window.hide();
                }
            }
        })
        .invoke_handler(tauri::generate_handler![
            list_apps,
            list_groups,
            discover_apps,
            launch_app,
            launch_app_admin,
            run_system_action,
            get_boot_shell_status,
            set_boot_shell,
            open_path_in_explorer,
            get_system_stats,
            get_policy_status,
            set_policy_mode,
            open_youtube_player,
            get_youtube_state,
            get_settings,
            update_settings,
            create_group,
            rename_group,
            delete_group,
            add_manual_app,
            update_app,
            delete_app,
            extract_missing_icons,
            reveal_in_explorer,
            set_brave_as_default,
            open_url_in_brave,
            pause_policy,
            rollback_strict_policy,
            list_notes,
            save_note,
            toggle_pin_note,
            delete_note,
            list_processes,
            kill_process,
            scan_desktop,
            organize_desktop,
            undo_desktop_organize,
            archive_old_desktop_files,
            clean_empty_desktop_folders,
            create_desktop_folder,
            trash_desktop_item,
            ask_ai_helper,
            close_youtube_player,
            export_config,
            import_config,
        ])
        .run(tauri::generate_context!())
        .expect("error while running Intrepid");
}
