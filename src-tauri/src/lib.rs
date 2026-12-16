pub mod discord_rpc;
pub mod image_upload;
pub mod models;
pub mod presets;
pub mod storage;
pub mod tray;
pub mod updater;

use std::path::PathBuf;
use std::sync::{Arc, Mutex};
use std::time::Duration;

use tauri::{AppHandle, Emitter, Manager, State, WindowEvent};
use tauri_plugin_autostart::MacosLauncher;

use crate::discord_rpc::RpcManager;
use crate::models::{
    ActivityConfig, AppSettings, DiscordAppLookup, PersistedState, Preset, RpcConnectionStatus,
    UpdateCheckResult,
};
use crate::presets::builtin_presets;
use crate::storage::{default_state_path, load_state_from_path, save_state_to_path};

pub struct AppState {
    pub persisted: Mutex<PersistedState>,
    pub state_path: PathBuf,
    pub rpc: RpcManager,
    pub latest_update: Mutex<Option<UpdateCheckResult>>,
}

impl AppState {
    fn save_locked(&self, guard: &PersistedState) -> Result<(), String> {
        save_state_to_path(&self.state_path, guard).map_err(|e| e.to_string())
    }
}

pub(crate) fn toggle_rpc_inner(app: &AppHandle) {
    let Some(state) = app.try_state::<AppState>() else {
        return;
    };
    if state.rpc.is_active() {
        state.rpc.disconnect();
    } else if let Ok(guard) = state.persisted.lock() {
        state.rpc.apply(guard.current_activity.clone(), true);
    }
    tray::refresh_tray_menu(app);
}

pub(crate) fn apply_preset_by_id_inner(app: &AppHandle, preset_id: &str) {
    let Some(state) = app.try_state::<AppState>() else {
        return;
    };
    let next_state = {
        let Ok(mut guard) = state.persisted.lock() else {
            return;
        };
        let Some(found) = guard.presets.iter().find(|p| p.id == preset_id).cloned() else {
            return;
        };
        guard.active_preset_id = found.id;
        guard.current_activity = found.activity;
        let _ = state.save_locked(&guard);
        guard.clone()
    };

    state.rpc.apply(next_state.current_activity.clone(), true);
    let _ = app.emit("app://state-changed", &next_state);
    tray::refresh_tray_menu(app);
}

#[tauri::command]
fn get_initial_state(
    state: State<'_, AppState>,
) -> Result<(PersistedState, RpcConnectionStatus, String), String> {
    let persisted = state
        .persisted
        .lock()
        .map_err(|_| "ошибка блокировки состояния".to_string())?
        .clone();
    let rpc_status = state.rpc.current_status();
    Ok((persisted, rpc_status, env!("CARGO_PKG_VERSION").to_string()))
}

#[tauri::command]
fn apply_activity(
    app: AppHandle,
    state: State<'_, AppState>,
    activity: ActivityConfig,
    reset_timer: bool,
) -> Result<PersistedState, String> {
    let snapshot = {
        let mut guard = state
            .persisted
            .lock()
            .map_err(|_| "ошибка блокировки состояния".to_string())?;
        guard.current_activity = activity.clone();
        state.save_locked(&guard)?;
        guard.clone()
    };
    state.rpc.apply(activity, reset_timer);
    tray::refresh_tray_menu(&app);
    Ok(snapshot)
}

#[tauri::command]
fn disconnect_rpc(app: AppHandle, state: State<'_, AppState>) -> Result<(), String> {
    state.rpc.disconnect();
    tray::refresh_tray_menu(&app);
    Ok(())
}

#[tauri::command]
fn save_draft_activity(
    state: State<'_, AppState>,
    activity: ActivityConfig,
) -> Result<PersistedState, String> {
    let mut guard = state
        .persisted
        .lock()
        .map_err(|_| "ошибка блокировки состояния".to_string())?;
    guard.current_activity = activity;
    state.save_locked(&guard)?;
    Ok(guard.clone())
}

#[tauri::command]
fn select_preset(
    app: AppHandle,
    state: State<'_, AppState>,
    preset_id: String,
    apply_if_connected: bool,
) -> Result<PersistedState, String> {
    let (snapshot, activity) = {
        let mut guard = state
            .persisted
            .lock()
            .map_err(|_| "ошибка блокировки состояния".to_string())?;
        let preset = guard
            .presets
            .iter()
            .find(|p| p.id == preset_id)
            .cloned()
            .ok_or_else(|| format!("пресет '{preset_id}' не найден"))?;
        guard.active_preset_id = preset.id;
        guard.current_activity = preset.activity.clone();
        state.save_locked(&guard)?;
        (guard.clone(), preset.activity)
    };

    if apply_if_connected && state.rpc.is_active() {
        state.rpc.apply(activity, false);
    }
    tray::refresh_tray_menu(&app);
    Ok(snapshot)
}

#[tauri::command]
fn save_preset(
    app: AppHandle,
    state: State<'_, AppState>,
    preset: Preset,
) -> Result<PersistedState, String> {
    let snapshot = {
        let mut guard = state
            .persisted
            .lock()
            .map_err(|_| "ошибка блокировки состояния".to_string())?;
        if let Some(existing) = guard.presets.iter_mut().find(|p| p.id == preset.id) {
            existing.name = preset.name.clone();
            existing.activity = preset.activity.clone();
        } else {
            guard.presets.push(preset.clone());
        }
        guard.active_preset_id = preset.id;
        guard.current_activity = preset.activity;
        state.save_locked(&guard)?;
        guard.clone()
    };
    tray::refresh_tray_menu(&app);
    Ok(snapshot)
}

#[tauri::command]
fn delete_preset(
    app: AppHandle,
    state: State<'_, AppState>,
    preset_id: String,
) -> Result<PersistedState, String> {
    let snapshot = {
        let mut guard = state
            .persisted
            .lock()
            .map_err(|_| "ошибка блокировки состояния".to_string())?;
        if let Some(pos) = guard.presets.iter().position(|p| p.id == preset_id) {
            if guard.presets[pos].builtin {
                return Err("встроенный пресет нельзя удалить (его можно сбросить)".to_string());
            }
            guard.presets.remove(pos);
            if guard.active_preset_id == preset_id && !guard.presets.is_empty() {
                guard.active_preset_id = guard.presets[0].id.clone();
                guard.current_activity = guard.presets[0].activity.clone();
            }
            state.save_locked(&guard)?;
        }
        guard.clone()
    };
    tray::refresh_tray_menu(&app);
    Ok(snapshot)
}

#[tauri::command]
fn reset_builtin_preset(
    app: AppHandle,
    state: State<'_, AppState>,
    preset_id: String,
) -> Result<PersistedState, String> {
    let factory = builtin_presets()
        .into_iter()
        .find(|p| p.id == preset_id)
        .ok_or_else(|| "фабричная версия пресета не найдена".to_string())?;

    let snapshot = {
        let mut guard = state
            .persisted
            .lock()
            .map_err(|_| "ошибка блокировки состояния".to_string())?;
        if let Some(existing) = guard.presets.iter_mut().find(|p| p.id == preset_id) {
            *existing = factory.clone();
        } else {
            guard.presets.push(factory.clone());
        }
        if guard.active_preset_id == preset_id {
            guard.current_activity = factory.activity.clone();
        }
        state.save_locked(&guard)?;
        guard.clone()
    };

    if state.rpc.is_active() && snapshot.active_preset_id == preset_id {
        state.rpc.apply(factory.activity, false);
    }
    tray::refresh_tray_menu(&app);
    Ok(snapshot)
}

#[tauri::command]
fn update_settings(
    state: State<'_, AppState>,
    settings: AppSettings,
) -> Result<PersistedState, String> {
    let mut guard = state
        .persisted
        .lock()
        .map_err(|_| "ошибка блокировки состояния".to_string())?;
    guard.settings = settings;
    state.save_locked(&guard)?;
    Ok(guard.clone())
}

#[tauri::command]
fn hide_to_tray(app: AppHandle) -> Result<(), String> {
    if let Some(win) = app.get_webview_window("main") {
        win.hide().map_err(|e| e.to_string())?;
    }
    Ok(())
}

#[tauri::command]
async fn upload_local_image(file_path: String) -> Result<String, String> {
    image_upload::upload_local_image(&file_path)
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command]
async fn lookup_discord_app(client_id: String) -> Result<DiscordAppLookup, String> {
    image_upload::lookup_discord_app(&client_id)
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command]
async fn check_updates(state: State<'_, AppState>) -> Result<UpdateCheckResult, String> {
    let result = updater::check_for_updates(None)
        .await
        .map_err(|e| e.to_string())?;
    if let Ok(mut guard) = state.latest_update.lock() {
        *guard = Some(result.clone());
    }
    Ok(result)
}

#[tauri::command]
async fn install_update(app: AppHandle, state: State<'_, AppState>) -> Result<(), String> {
    let info = {
        let cached = state
            .latest_update
            .lock()
            .ok()
            .and_then(|g| g.clone());
        match cached {
            Some(v) if v.update_available => v,
            _ => updater::check_for_updates(None)
                .await
                .map_err(|e| e.to_string())?,
        }
    };

    if !info.update_available {
        return Err("У вас уже установлена последняя версия VibeCord.".to_string());
    }

    let app_clone = app.clone();
    updater::download_and_install_update(&info, None, move |progress| {
        let _ = app_clone.emit("updater://progress", &progress);
    })
    .await
    .map_err(|e| e.to_string())?;

    Ok(())
}

#[tauri::command]
fn restart_after_update(app: AppHandle, state: State<'_, AppState>) {
    state.rpc.shutdown();
    app.restart();
}

pub fn run(start_minimized_cli: bool) {
    updater::cleanup_stale_backup();

    let state_path = default_state_path().unwrap_or_else(|_| PathBuf::from("vibecord-state.json"));
    let initial_persisted = load_state_from_path(&state_path).unwrap_or_else(|_| presets::default_state());

    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_autostart::init(
            MacosLauncher::LaunchAgent,
            Some(vec!["--minimized"]),
        ))
        .setup(move |app| {
            let app_handle = app.handle().clone();
            let app_handle_for_rpc = app_handle.clone();

            let rpc = RpcManager::new(Arc::new(move |status| {
                let _ = app_handle_for_rpc.emit("rpc://status", &status);
                tray::refresh_tray_menu(&app_handle_for_rpc);
            }));

            let should_auto_connect = initial_persisted.settings.auto_connect_on_launch;
            let should_auto_update = initial_persisted.settings.auto_check_updates;
            let should_start_minimized =
                start_minimized_cli || initial_persisted.settings.start_minimized;
            let initial_activity = initial_persisted.current_activity.clone();

            app.manage(AppState {
                persisted: Mutex::new(initial_persisted),
                state_path,
                rpc,
                latest_update: Mutex::new(None),
            });

            if let Err(err) = tray::setup_tray(&app_handle) {
                eprintln!("Предупреждение: не удалось создать иконку в системном трее: {err}");
            }

            if should_start_minimized {
                if let Some(win) = app.get_webview_window("main") {
                    let _ = win.hide();
                }
            }

            if should_auto_connect {
                let state = app.state::<AppState>();
                state.rpc.apply(initial_activity, true);
            }

            // Automatic startup + periodic (every 4 hours) background update check
            let update_handle = app_handle.clone();
            tauri::async_runtime::spawn(async move {
                tokio::time::sleep(Duration::from_secs(2)).await;
                let mut first_run = true;
                loop {
                    let enabled = update_handle
                        .try_state::<AppState>()
                        .and_then(|s| s.persisted.lock().ok().map(|g| g.settings.auto_check_updates))
                        .unwrap_or(should_auto_update);

                    if enabled || first_run {
                        first_run = false;
                        if enabled {
                            if let Ok(info) = updater::check_for_updates(None).await {
                                if let Some(st) = update_handle.try_state::<AppState>() {
                                    if let Ok(mut guard) = st.latest_update.lock() {
                                        *guard = Some(info.clone());
                                    }
                                }
                                let _ = update_handle.emit("updater://checked", &info);
                            }
                        }
                    }
                    tokio::time::sleep(Duration::from_secs(4 * 3600)).await;
                }
            });

            Ok(())
        })
        .on_window_event(|window, event| {
            if let WindowEvent::CloseRequested { api, .. } = event {
                let close_to_tray = window
                    .app_handle()
                    .try_state::<AppState>()
                    .and_then(|s| s.persisted.lock().ok().map(|g| g.settings.close_to_tray))
                    .unwrap_or(true);

                if close_to_tray {
                    api.prevent_close();
                    let _ = window.hide();
                } else if let Some(state) = window.app_handle().try_state::<AppState>() {
                    state.rpc.shutdown();
                }
            }
        })
        .invoke_handler(tauri::generate_handler![
            get_initial_state,
            apply_activity,
            disconnect_rpc,
            save_draft_activity,
            select_preset,
            save_preset,
            delete_preset,
            reset_builtin_preset,
            update_settings,
            hide_to_tray,
            upload_local_image,
            lookup_discord_app,
            check_updates,
            install_update,
            restart_after_update,
        ])
        .run(tauri::generate_context!())
        .expect("ошибка запуска приложения VibeCord");
}
