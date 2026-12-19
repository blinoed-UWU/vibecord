pub mod discord_rpc;
pub mod http_client;
pub mod image_upload;
pub mod models;
pub mod presets;
pub mod single_instance;
pub mod storage;
pub mod tray;
pub mod updater;

use std::collections::{HashSet, VecDeque};
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicU64, Ordering};
use std::sync::{Arc, Mutex};
use std::time::{Duration, Instant, SystemTime, UNIX_EPOCH};

use tauri::{AppHandle, Emitter, Manager, State, WindowEvent};
use tauri_plugin_autostart::MacosLauncher;
use tokio::sync::Notify;

use crate::discord_rpc::{unix_now, RpcManager};
use crate::models::{
    ActivityConfig, AppSettings, DiscordAppLookup, PersistedState, Preset, RotationConfig,
    RpcConnectionStatus, RpcLogEntry, UpdateCheckResult,
};
use crate::presets::builtin_presets;
use crate::single_instance::SingleInstanceGuard;
use crate::storage::{
    default_state_path, export_presets_to_path, import_presets_from_path,
    load_state_from_path_with_migration, save_state_to_path,
};

const MAX_RPC_LOGS: usize = 80;

pub struct AppState {
    pub persisted: Mutex<PersistedState>,
    pub state_path: PathBuf,
    pub rpc: RpcManager,
    pub rpc_logs: Arc<Mutex<VecDeque<RpcLogEntry>>>,
    pub latest_update: Mutex<Option<UpdateCheckResult>>,
    pub last_rotation_at: Mutex<Instant>,
    pub rotation_notify: Arc<Notify>,
    pub rotation_counter: AtomicU64,
    pub single_instance: SingleInstanceGuard,
}

impl AppState {
    fn save_locked(&self, guard: &PersistedState) -> Result<(), String> {
        save_state_to_path(&self.state_path, guard).map_err(|e| e.to_string())
    }

    fn reset_rotation_clock_quiet(&self) {
        if let Ok(mut ts) = self.last_rotation_at.lock() {
            *ts = Instant::now();
        }
    }

    fn reset_rotation_clock(&self) {
        self.reset_rotation_clock_quiet();
        self.rotation_notify.notify_one();
    }

    fn notify_rotation(&self) {
        self.rotation_notify.notify_one();
    }

    fn next_rotation_seed(&self) -> u64 {
        let nanos = SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .map_or(0, |d| d.as_nanos() as u64);
        let step = self.rotation_counter.fetch_add(1, Ordering::Relaxed);
        nanos ^ step.wrapping_mul(0x517C_C1B7_2722_0A95)
    }
}

/// Event-driven wait primitive for the auto-rotation background loop:
/// - When `!enabled` or `!rpc_active`, parks indefinitely on `notify.notified()` (0.00% CPU wakeups).
/// - When active, races `tokio::time::sleep(remaining)` against `notify.notified()` via `tokio::select!`
///   so interval edits or preset switches take effect immediately without waiting for an old sleep.
///
/// Returns `true` when the rotation interval elapsed, or `false` when woken by a state notification.
pub(crate) async fn wait_rotation_tick(
    notify: &Notify,
    enabled: bool,
    rpc_active: bool,
    remaining: Option<Duration>,
) -> bool {
    if !enabled || !rpc_active {
        notify.notified().await;
        return false;
    }

    match remaining {
        Some(dur) if !dur.is_zero() => {
            tokio::select! {
                () = tokio::time::sleep(dur) => true,
                () = notify.notified() => false,
            }
        }
        _ => true,
    }
}

fn push_rpc_log(logs: &Arc<Mutex<VecDeque<RpcLogEntry>>>, app: &AppHandle, entry: RpcLogEntry) {
    if let Ok(mut guard) = logs.lock() {
        guard.push_back(entry.clone());
        while guard.len() > MAX_RPC_LOGS {
            guard.pop_front();
        }
    }
    let _ = app.emit("rpc://log", &entry);
}

/// Select the next preset ID for rotation (sequential or shuffle without immediate repeat).
/// Falls back to all available presets when `rotation.preset_ids` is empty or contains no valid IDs.
pub fn pick_next_rotation_preset(
    presets: &[Preset],
    rotation: &RotationConfig,
    current_active_id: &str,
    rng_seed: u64,
) -> Option<String> {
    let available: HashSet<&str> = presets.iter().map(|p| p.id.as_str()).collect();
    let mut seen = HashSet::new();
    let mut pool: Vec<&str> = rotation
        .preset_ids
        .iter()
        .map(String::as_str)
        .filter(|id| available.contains(id) && seen.insert(*id))
        .collect();

    if pool.is_empty() {
        pool = presets.iter().map(|p| p.id.as_str()).collect();
    }
    if pool.is_empty() {
        return None;
    }
    if pool.len() == 1 {
        return Some(pool[0].to_string());
    }

    if rotation.shuffle {
        let candidates: Vec<&str> = pool
            .iter()
            .copied()
            .filter(|&id| id != current_active_id)
            .collect();
        let choice_slice = if candidates.is_empty() {
            &pool
        } else {
            &candidates
        };

        // SplitMix64 mixing for uniform, crate-free pseudo-random selection
        let mut z = rng_seed.wrapping_add(0x9E37_79B9_7F4A_7C15);
        z = (z ^ (z >> 30)).wrapping_mul(0xBF58_476D_1CE4_E5B9);
        z = (z ^ (z >> 27)).wrapping_mul(0x94D0_49BB_1331_11EB);
        z ^= z >> 31;
        let idx = (z as usize) % choice_slice.len();
        return Some(choice_slice[idx].to_string());
    }

    let next_idx = pool
        .iter()
        .position(|&id| id == current_active_id)
        .map_or(0, |pos| (pos + 1) % pool.len());
    Some(pool[next_idx].to_string())
}

fn advance_rotation_with_state(
    app: &AppHandle,
    state: &AppState,
    reason: &str,
) -> Result<PersistedState, String> {
    let seed = state.next_rotation_seed();
    let (snapshot, preset_name, activity) = {
        let mut guard = state
            .persisted
            .lock()
            .map_err(|_| "ошибка блокировки состояния".to_string())?;
        let next_id = pick_next_rotation_preset(
            &guard.presets,
            &guard.rotation,
            &guard.active_preset_id,
            seed,
        )
        .ok_or_else(|| "нет доступных пресетов для переключения".to_string())?;

        let found = guard
            .presets
            .iter()
            .find(|p| p.id == next_id)
            .cloned()
            .ok_or_else(|| format!("пресет '{next_id}' не найден"))?;

        guard.active_preset_id = found.id;
        guard.current_activity = found.activity.clone();
        state.save_locked(&guard)?;
        (guard.clone(), found.name, found.activity)
    };

    state.reset_rotation_clock_quiet();
    if state.rpc.is_active() {
        state.rpc.apply(activity, true);
    }

    push_rpc_log(
        &state.rpc_logs,
        app,
        RpcLogEntry {
            timestamp_unix: unix_now(),
            level: "info".to_string(),
            message: format!("{reason}: «{preset_name}»"),
        },
    );
    let _ = app.emit("app://state-changed", &snapshot);
    tray::refresh_tray_menu(app);
    Ok(snapshot)
}

pub(crate) fn shutdown_app_inner(app: &AppHandle) {
    if let Some(state) = app.try_state::<AppState>() {
        state.single_instance.release();
        state.rpc.shutdown();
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
    state.notify_rotation();
    tray::refresh_tray_menu(app);
}

pub(crate) fn reset_rpc_timer_inner(app: &AppHandle) {
    let Some(state) = app.try_state::<AppState>() else {
        return;
    };
    state.rpc.reset_timer();
}

pub(crate) fn trigger_rotation_next_inner(app: &AppHandle) {
    let Some(state) = app.try_state::<AppState>() else {
        return;
    };
    let _ = advance_rotation_with_state(app, &state, "Следующий пресет (трей)");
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

    state.reset_rotation_clock();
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
    state.notify_rotation();
    tray::refresh_tray_menu(&app);
    Ok(snapshot)
}

#[tauri::command]
fn disconnect_rpc(app: AppHandle, state: State<'_, AppState>) -> Result<(), String> {
    state.rpc.disconnect();
    state.notify_rotation();
    tray::refresh_tray_menu(&app);
    Ok(())
}

#[tauri::command]
fn reset_rpc_timer(state: State<'_, AppState>) -> Result<(), String> {
    state.rpc.reset_timer();
    Ok(())
}

#[tauri::command]
fn reconnect_rpc(app: AppHandle, state: State<'_, AppState>) -> Result<(), String> {
    let fallback = state
        .persisted
        .lock()
        .ok()
        .map(|guard| guard.current_activity.clone());
    state.rpc.force_reconnect(fallback);
    state.notify_rotation();
    tray::refresh_tray_menu(&app);
    Ok(())
}

#[tauri::command]
fn get_rpc_logs(state: State<'_, AppState>) -> Result<Vec<RpcLogEntry>, String> {
    let guard = state
        .rpc_logs
        .lock()
        .map_err(|_| "ошибка блокировки журнала RPC".to_string())?;
    Ok(guard.iter().cloned().collect())
}

#[tauri::command]
fn clear_rpc_logs(state: State<'_, AppState>) -> Result<(), String> {
    let mut guard = state
        .rpc_logs
        .lock()
        .map_err(|_| "ошибка блокировки журнала RPC".to_string())?;
    guard.clear();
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

    state.reset_rotation_clock();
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
    mut preset: Preset,
) -> Result<PersistedState, String> {
    if preset.category.trim().is_empty() {
        preset.category = "custom".to_string();
    }
    let snapshot = {
        let mut guard = state
            .persisted
            .lock()
            .map_err(|_| "ошибка блокировки состояния".to_string())?;
        if let Some(existing) = guard.presets.iter_mut().find(|p| p.id == preset.id) {
            existing.name = preset.name.clone();
            existing.activity = preset.activity.clone();
            existing.favorite = preset.favorite;
            if !existing.builtin {
                existing.category = preset.category.clone();
            }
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
fn toggle_favorite_preset(
    app: AppHandle,
    state: State<'_, AppState>,
    preset_id: String,
) -> Result<PersistedState, String> {
    let snapshot = {
        let mut guard = state
            .persisted
            .lock()
            .map_err(|_| "ошибка блокировки состояния".to_string())?;
        let preset = guard
            .presets
            .iter_mut()
            .find(|p| p.id == preset_id)
            .ok_or_else(|| format!("пресет '{preset_id}' не найден"))?;
        preset.favorite = !preset.favorite;
        state.save_locked(&guard)?;
        guard.clone()
    };
    tray::refresh_tray_menu(&app);
    Ok(snapshot)
}

#[tauri::command]
fn rename_preset(
    app: AppHandle,
    state: State<'_, AppState>,
    preset_id: String,
    name: String,
) -> Result<PersistedState, String> {
    let trimmed = name.trim();
    if trimmed.is_empty() {
        return Err("название пресета не может быть пустым".to_string());
    }
    let snapshot = {
        let mut guard = state
            .persisted
            .lock()
            .map_err(|_| "ошибка блокировки состояния".to_string())?;
        let preset = guard
            .presets
            .iter_mut()
            .find(|p| p.id == preset_id)
            .ok_or_else(|| format!("пресет '{preset_id}' не найден"))?;
        preset.name = trimmed.to_string();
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
            guard.rotation.preset_ids.retain(|id| id != &preset_id);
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
fn update_rotation(
    state: State<'_, AppState>,
    mut rotation: RotationConfig,
) -> Result<PersistedState, String> {
    rotation.interval_minutes = rotation.interval_minutes.clamp(1, 1440);
    let snapshot = {
        let mut guard = state
            .persisted
            .lock()
            .map_err(|_| "ошибка блокировки состояния".to_string())?;
        let valid_ids: HashSet<&str> = guard.presets.iter().map(|p| p.id.as_str()).collect();
        let mut seen = HashSet::new();
        rotation
            .preset_ids
            .retain(|id| valid_ids.contains(id.as_str()) && seen.insert(id.clone()));
        guard.rotation = rotation;
        state.save_locked(&guard)?;
        guard.clone()
    };
    state.reset_rotation_clock();
    Ok(snapshot)
}

#[tauri::command]
fn trigger_rotation_next(
    app: AppHandle,
    state: State<'_, AppState>,
) -> Result<PersistedState, String> {
    advance_rotation_with_state(&app, &state, "Переключение пресета")
}

#[tauri::command]
fn export_presets_file(
    state: State<'_, AppState>,
    file_path: String,
) -> Result<usize, String> {
    let presets = state
        .persisted
        .lock()
        .map_err(|_| "ошибка блокировки состояния".to_string())?
        .presets
        .clone();
    export_presets_to_path(Path::new(&file_path), &presets).map_err(|e| e.to_string())
}

#[tauri::command]
fn import_presets_file(
    app: AppHandle,
    state: State<'_, AppState>,
    file_path: String,
) -> Result<(PersistedState, usize), String> {
    let (snapshot, imported_count) = {
        let mut guard = state
            .persisted
            .lock()
            .map_err(|_| "ошибка блокировки состояния".to_string())?;
        let count = import_presets_from_path(Path::new(&file_path), &mut guard)
            .map_err(|e| e.to_string())?;
        state.save_locked(&guard)?;
        (guard.clone(), count)
    };
    tray::refresh_tray_menu(&app);
    Ok((snapshot, imported_count))
}

#[tauri::command]
fn update_settings(
    state: State<'_, AppState>,
    mut settings: AppSettings,
) -> Result<PersistedState, String> {
    if settings.accent_theme.trim().is_empty() {
        settings.accent_theme = "blurple".to_string();
    }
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
    state.single_instance.release();
    state.rpc.shutdown();
    app.restart();
}

pub fn run(start_minimized_cli: bool, single_instance: SingleInstanceGuard) {
    updater::cleanup_stale_backup();

    let state_path = default_state_path().unwrap_or_else(|_| PathBuf::from("vibecord-state.json"));
    let (initial_persisted, migrated) = load_state_from_path_with_migration(&state_path)
        .unwrap_or_else(|_| (presets::default_state(), false));
    if migrated {
        let _ = save_state_to_path(&state_path, &initial_persisted);
    }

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
            let app_handle_for_logs = app_handle.clone();
            let app_handle_for_si = app_handle.clone();

            let rpc_logs = Arc::new(Mutex::new(VecDeque::with_capacity(MAX_RPC_LOGS)));
            let rpc_logs_for_cb = Arc::clone(&rpc_logs);

            let rpc = RpcManager::new(
                Arc::new(move |status| {
                    let _ = app_handle_for_rpc.emit("rpc://status", &status);
                    if let Some(st) = app_handle_for_rpc.try_state::<AppState>() {
                        st.notify_rotation();
                    }
                    tray::refresh_tray_menu(&app_handle_for_rpc);
                }),
                Arc::new(move |entry| {
                    push_rpc_log(&rpc_logs_for_cb, &app_handle_for_logs, entry);
                }),
            );

            single_instance.start_listener(move || {
                tray::show_main_window(&app_handle_for_si);
            });

            let should_auto_connect = initial_persisted.settings.auto_connect_on_launch;
            let should_auto_update = initial_persisted.settings.auto_check_updates;
            let should_start_minimized =
                start_minimized_cli || initial_persisted.settings.start_minimized;
            let initial_activity = initial_persisted.current_activity.clone();
            let rotation_notify = Arc::new(Notify::new());
            let rotation_notify_for_task = Arc::clone(&rotation_notify);

            app.manage(AppState {
                persisted: Mutex::new(initial_persisted),
                state_path,
                rpc,
                rpc_logs,
                latest_update: Mutex::new(None),
                last_rotation_at: Mutex::new(Instant::now()),
                rotation_notify,
                rotation_counter: AtomicU64::new(1),
                single_instance,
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
                state.notify_rotation();
            }

            // Event-driven zero-polling background auto-rotation task
            let rotation_handle = app_handle.clone();
            tauri::async_runtime::spawn(async move {
                loop {
                    let (enabled, rpc_active, remaining) = {
                        let Some(state) = rotation_handle.try_state::<AppState>() else {
                            break;
                        };
                        let (enabled, interval_minutes) = match state.persisted.lock() {
                            Ok(guard) => (
                                guard.rotation.enabled,
                                guard.rotation.interval_minutes.clamp(1, 1440),
                            ),
                            Err(_) => (false, 15),
                        };
                        let rpc_active = state.rpc.is_active();

                        if !enabled || !rpc_active {
                            state.reset_rotation_clock_quiet();
                            (enabled, rpc_active, None)
                        } else {
                            let interval =
                                Duration::from_secs(u64::from(interval_minutes) * 60);
                            let elapsed = state
                                .last_rotation_at
                                .lock()
                                .map(|ts| ts.elapsed())
                                .unwrap_or(Duration::ZERO);
                            (enabled, rpc_active, Some(interval.saturating_sub(elapsed)))
                        }
                    };

                    let timer_elapsed = wait_rotation_tick(
                        &rotation_notify_for_task,
                        enabled,
                        rpc_active,
                        remaining,
                    )
                    .await;

                    if !timer_elapsed {
                        continue;
                    }

                    let Some(state) = rotation_handle.try_state::<AppState>() else {
                        break;
                    };
                    let should_advance = state
                        .persisted
                        .lock()
                        .map(|g| g.rotation.enabled)
                        .unwrap_or(false)
                        && state.rpc.is_active();
                    if should_advance {
                        let _ = advance_rotation_with_state(
                            &rotation_handle,
                            &state,
                            "Автосмена пресета",
                        );
                    }
                }
            });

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
                } else {
                    shutdown_app_inner(window.app_handle());
                }
            }
        })
        .invoke_handler(tauri::generate_handler![
            get_initial_state,
            apply_activity,
            disconnect_rpc,
            reset_rpc_timer,
            reconnect_rpc,
            get_rpc_logs,
            clear_rpc_logs,
            save_draft_activity,
            select_preset,
            save_preset,
            toggle_favorite_preset,
            rename_preset,
            delete_preset,
            reset_builtin_preset,
            update_rotation,
            trigger_rotation_next,
            export_presets_file,
            import_presets_file,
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

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn rotation_sequential_cycles_subset_and_wraps_around() {
        let presets = builtin_presets();
        let rotation = RotationConfig {
            enabled: true,
            interval_minutes: 10,
            shuffle: false,
            preset_ids: vec![
                "vibecode".to_string(),
                "gemini_vibe".to_string(),
                "claude_vibe".to_string(),
            ],
        };

        assert_eq!(
            pick_next_rotation_preset(&presets, &rotation, "vibecode", 1).as_deref(),
            Some("gemini_vibe")
        );
        assert_eq!(
            pick_next_rotation_preset(&presets, &rotation, "gemini_vibe", 2).as_deref(),
            Some("claude_vibe")
        );
        assert_eq!(
            pick_next_rotation_preset(&presets, &rotation, "claude_vibe", 3).as_deref(),
            Some("vibecode")
        );
        // Active preset outside subset jumps to first element of subset
        assert_eq!(
            pick_next_rotation_preset(&presets, &rotation, "night_lofi", 4).as_deref(),
            Some("vibecode")
        );
    }

    #[test]
    fn rotation_shuffle_never_repeats_current_preset() {
        let presets = builtin_presets();
        let rotation = RotationConfig {
            enabled: true,
            interval_minutes: 5,
            shuffle: true,
            preset_ids: vec![
                "vibecode".to_string(),
                "gemini_vibe".to_string(),
                "claude_vibe".to_string(),
                "night_lofi".to_string(),
            ],
        };

        let mut picked_set = HashSet::new();
        for seed in 0..50 {
            let next = pick_next_rotation_preset(&presets, &rotation, "vibecode", seed)
                .expect("next preset");
            assert_ne!(next, "vibecode");
            picked_set.insert(next);
        }
        // Across 50 seeds, all 3 other candidates should be visited
        assert_eq!(picked_set.len(), 3);
    }

    #[test]
    fn rotation_falls_back_to_all_presets_when_list_empty_and_handles_singleton() {
        let presets = builtin_presets();
        let empty_rotation = RotationConfig {
            enabled: true,
            interval_minutes: 15,
            shuffle: false,
            preset_ids: vec![],
        };
        assert_eq!(
            pick_next_rotation_preset(&presets, &empty_rotation, "vibecode", 0).as_deref(),
            Some("limit_bug")
        );

        let singleton_rotation = RotationConfig {
            enabled: true,
            interval_minutes: 15,
            shuffle: true,
            preset_ids: vec!["night_lofi".to_string()],
        };
        assert_eq!(
            pick_next_rotation_preset(&presets, &singleton_rotation, "night_lofi", 99).as_deref(),
            Some("night_lofi")
        );
    }

    #[tokio::test]
    async fn event_driven_rotation_parks_when_disabled_and_preempts_long_sleep_on_notify() {
        let notify = Arc::new(Notify::new());

        // 1. Disabled rotation parks indefinitely on Notify without polling until notified
        let notify_clone = Arc::clone(&notify);
        let waiter = tokio::spawn(async move {
            wait_rotation_tick(&notify_clone, false, true, Some(Duration::from_millis(5))).await
        });
        tokio::time::sleep(Duration::from_millis(20)).await;
        assert!(!waiter.is_finished(), "disabled rotation must not wake on timer");
        notify.notify_one();
        let fired = waiter.await.expect("join disabled waiter");
        assert!(!fired, "woken by notify returns false to recompute state");

        // 2. Active rotation with 60-minute sleep is immediately preempted when interval changes
        let notify_clone2 = Arc::clone(&notify);
        let start = Instant::now();
        let long_sleep_waiter = tokio::spawn(async move {
            wait_rotation_tick(
                &notify_clone2,
                true,
                true,
                Some(Duration::from_secs(60 * 60)),
            )
            .await
        });
        tokio::time::sleep(Duration::from_millis(10)).await;
        notify.notify_one();
        let preempted = long_sleep_waiter.await.expect("join preempted waiter");
        assert!(!preempted);
        assert!(start.elapsed() < Duration::from_secs(1));

        // 3. Active rotation fires true once the updated short interval elapses
        let timer_fired = wait_rotation_tick(
            &notify,
            true,
            true,
            Some(Duration::from_millis(15)),
        )
        .await;
        assert!(timer_fired);
    }
}
