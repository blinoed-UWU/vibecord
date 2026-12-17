use tauri::image::Image;
use tauri::menu::{Menu, MenuItem, PredefinedMenuItem, Submenu};
use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
use tauri::{AppHandle, Emitter, Manager};

use crate::models::Preset;
use crate::{
    apply_preset_by_id_inner, reset_rpc_timer_inner, shutdown_app_inner, toggle_rpc_inner,
    trigger_rotation_next_inner, AppState,
};

pub const TRAY_ID: &str = "vibecord-tray";
const MAX_TRAY_PRESETS: usize = 10;

fn ordered_tray_presets(presets: &[Preset]) -> Vec<&Preset> {
    presets
        .iter()
        .filter(|p| p.favorite)
        .chain(presets.iter().filter(|p| !p.favorite))
        .take(MAX_TRAY_PRESETS)
        .collect()
}

pub fn build_tray_menu(
    app: &AppHandle,
    is_active: bool,
    active_preset_id: &str,
    presets: &[Preset],
) -> tauri::Result<Menu<tauri::Wry>> {
    let active_name = presets
        .iter()
        .find(|p| p.id == active_preset_id)
        .map(|p| p.name.as_str())
        .unwrap_or("Кастомный статус");

    let status_label = if is_active {
        format!("● {active_name}")
    } else {
        format!("○ {active_name} (выкл.)")
    };
    let status_item = MenuItem::with_id(app, "tray_status_info", status_label, false, None::<&str>)?;
    let show_item = MenuItem::with_id(app, "tray_show", "Открыть VibeCord", true, None::<&str>)?;
    let toggle_label = if is_active {
        "Выключить статус"
    } else {
        "Включить статус"
    };
    let toggle_item = MenuItem::with_id(app, "tray_toggle", toggle_label, true, None::<&str>)?;
    let reset_timer_item = MenuItem::with_id(
        app,
        "tray_reset_timer",
        "Сбросить таймер",
        is_active,
        None::<&str>,
    )?;
    let next_preset_item = MenuItem::with_id(
        app,
        "tray_next_preset",
        "Следующий пресет",
        !presets.is_empty(),
        None::<&str>,
    )?;

    let preset_submenu = Submenu::with_id(app, "tray_presets_menu", "Быстрый пресет", true)?;
    for preset in ordered_tray_presets(presets) {
        let prefix = if preset.id == active_preset_id {
            "✓ "
        } else if preset.favorite {
            "★ "
        } else {
            "   "
        };
        let label = format!("{prefix}{}", preset.name);
        let id = format!("tray_preset::{}", preset.id);
        let item = MenuItem::with_id(app, id, label, true, None::<&str>)?;
        preset_submenu.append(&item)?;
    }

    let update_item =
        MenuItem::with_id(app, "tray_updates", "Проверить обновления", true, None::<&str>)?;
    let quit_item = MenuItem::with_id(app, "tray_quit", "Выйти полностью", true, None::<&str>)?;

    let sep1 = PredefinedMenuItem::separator(app)?;
    let sep2 = PredefinedMenuItem::separator(app)?;

    Menu::with_items(
        app,
        &[
            &status_item,
            &sep1,
            &show_item,
            &toggle_item,
            &reset_timer_item,
            &next_preset_item,
            &preset_submenu,
            &sep2,
            &update_item,
            &quit_item,
        ],
    )
}

pub fn refresh_tray_menu(app: &AppHandle) {
    let Some(state) = app.try_state::<AppState>() else {
        return;
    };
    let is_active = state.rpc.is_active();
    let (active_id, presets) = match state.persisted.lock() {
        Ok(guard) => (guard.active_preset_id.clone(), guard.presets.clone()),
        Err(_) => return,
    };

    let active_name = presets
        .iter()
        .find(|p| p.id == active_id)
        .map(|p| p.name.as_str())
        .unwrap_or("Кастомный статус");

    if let Some(tray) = app.tray_by_id(TRAY_ID) {
        if let Ok(menu) = build_tray_menu(app, is_active, &active_id, &presets) {
            let _ = tray.set_menu(Some(menu));
        }
        let tooltip = if is_active {
            format!("VibeCord — {active_name}")
        } else {
            "VibeCord — статус выключен".to_string()
        };
        let _ = tray.set_tooltip(Some(tooltip));
    }
}

pub fn show_main_window(app: &AppHandle) {
    if let Some(win) = app.get_webview_window("main") {
        let _ = win.unminimize();
        let _ = win.show();
        let _ = win.set_focus();
    }
}

pub fn setup_tray(app: &AppHandle) -> tauri::Result<()> {
    let state = app.state::<AppState>();
    let (active_id, presets) = match state.persisted.lock() {
        Ok(guard) => (guard.active_preset_id.clone(), guard.presets.clone()),
        Err(_) => (String::new(), Vec::new()),
    };

    let menu = build_tray_menu(app, state.rpc.is_active(), &active_id, &presets)?;
    let icon_bytes = include_bytes!("../icons/32x32.png");
    let icon = Image::from_bytes(icon_bytes)?;

    let builder = TrayIconBuilder::with_id(TRAY_ID)
        .icon(icon)
        .menu(&menu)
        .tooltip("VibeCord — Статус Discord")
        .show_menu_on_left_click(false)
        .on_menu_event(|app, event| {
            let id = event.id().as_ref();
            if id == "tray_show" {
                show_main_window(app);
            } else if id == "tray_toggle" {
                toggle_rpc_inner(app);
            } else if id == "tray_reset_timer" {
                reset_rpc_timer_inner(app);
            } else if id == "tray_next_preset" {
                trigger_rotation_next_inner(app);
            } else if id == "tray_updates" {
                show_main_window(app);
                let _ = app.emit("app://open-updater", ());
            } else if id == "tray_quit" {
                shutdown_app_inner(app);
                app.exit(0);
            } else if let Some(preset_id) = id.strip_prefix("tray_preset::") {
                apply_preset_by_id_inner(app, preset_id);
            }
        })
        .on_tray_icon_event(|tray, event| {
            if let TrayIconEvent::Click {
                button: MouseButton::Left,
                button_state: MouseButtonState::Up,
                ..
            } = event
            {
                show_main_window(tray.app_handle());
            }
        });

    builder.build(app)?;
    Ok(())
}
