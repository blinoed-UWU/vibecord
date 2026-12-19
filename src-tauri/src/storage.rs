use std::collections::HashSet;
use std::ffi::OsString;
use std::fs;
use std::io::Write;
use std::path::{Path, PathBuf};

use anyhow::{bail, Context, Result};
use serde::{Deserialize, Serialize};
use uuid::Uuid;

use crate::discord_rpc::unix_now;
use crate::models::{PersistedState, Preset};
use crate::presets::{builtin_presets, default_state, DEFAULT_CHATGPT_APP_ID};

const APP_DIR_NAME: &str = "vibecord";
const STATE_FILE_NAME: &str = "state.json";
const MAX_IMPORT_BYTES: u64 = 5 * 1024 * 1024; // 5 MB safety limit

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PresetExportFile {
    pub version: u32,
    pub exported_at_unix: u64,
    pub presets: Vec<Preset>,
}

pub fn default_state_path() -> Result<PathBuf> {
    let base = dirs::config_dir().context("не удалось определить директорию конфигурации ОС")?;
    Ok(base.join(APP_DIR_NAME).join(STATE_FILE_NAME))
}

/// Build the backup path `<filename>.corrupt.bak` (e.g. `state.json.corrupt.bak`)
/// used when recovering from a truncated or corrupted state file.
pub fn corrupt_backup_path(path: &Path) -> PathBuf {
    let mut file_name = path
        .file_name()
        .map(|n| n.to_os_string())
        .unwrap_or_else(|| OsString::from(STATE_FILE_NAME));
    file_name.push(".corrupt.bak");
    path.with_file_name(file_name)
}

fn backup_corrupt_state_file(path: &Path, reason: &str) {
    let backup = corrupt_backup_path(path);
    let backed_up = fs::rename(path, &backup)
        .or_else(|_| fs::copy(path, &backup).map(|_| ()))
        .is_ok();

    if backed_up {
        eprintln!(
            "Предупреждение: файл состояния {} поврежден ({reason}); резервная копия сохранена в {}, загружены настройки по умолчанию.",
            path.display(),
            backup.display()
        );
    } else {
        eprintln!(
            "Предупреждение: файл состояния {} поврежден ({reason}); не удалось создать резервную копию {}, загружены настройки по умолчанию.",
            path.display(),
            backup.display()
        );
    }
}

pub fn load_state_from_path_with_migration(path: &Path) -> Result<(PersistedState, bool)> {
    if !path.exists() {
        return Ok((default_state(), false));
    }

    let raw_bytes = fs::read(path)
        .with_context(|| format!("не удалось прочитать файл состояния {}", path.display()))?;

    let raw_str = match std::str::from_utf8(&raw_bytes) {
        Ok(s) => s,
        Err(utf8_err) => {
            backup_corrupt_state_file(path, &format!("некорректный UTF-8: {utf8_err}"));
            return Ok((default_state(), true));
        }
    };

    let mut loaded: PersistedState = match serde_json::from_str(raw_str) {
        Ok(parsed) => parsed,
        Err(json_err) => {
            backup_corrupt_state_file(path, &format!("ошибка разбора JSON: {json_err}"));
            return Ok((default_state(), true));
        }
    };

    let migrated = merge_missing_builtins(&mut loaded);
    Ok((loaded, migrated))
}

pub fn load_state_from_path(path: &Path) -> Result<PersistedState> {
    let (state, _) = load_state_from_path_with_migration(path)?;
    Ok(state)
}

pub fn save_state_to_path(path: &Path, state: &PersistedState) -> Result<()> {
    if let Some(parent) = path.parent() {
        if !parent.as_os_str().is_empty() {
            fs::create_dir_all(parent).with_context(|| {
                format!(
                    "не удалось создать директорию конфигурации {}",
                    parent.display()
                )
            })?;
        }
    }

    let tmp_name = format!(
        ".{}.{}.tmp",
        path.file_name()
            .and_then(|n| n.to_str())
            .unwrap_or(STATE_FILE_NAME),
        Uuid::new_v4().simple()
    );
    let tmp_path = match path.parent() {
        Some(parent) if !parent.as_os_str().is_empty() => parent.join(tmp_name),
        _ => PathBuf::from(tmp_name),
    };

    let serialized =
        serde_json::to_string_pretty(state).context("ошибка сериализации состояния")?;

    let write_res: Result<()> = (|| {
        let mut file = fs::File::create(&tmp_path).with_context(|| {
            format!("не удалось создать временный файл {}", tmp_path.display())
        })?;
        file.write_all(serialized.as_bytes()).with_context(|| {
            format!("не удалось записать временный файл {}", tmp_path.display())
        })?;
        file.sync_all().with_context(|| {
            format!(
                "не удалось синхронизировать временный файл {}",
                tmp_path.display()
            )
        })?;
        Ok(())
    })();

    if let Err(err) = write_res {
        let _ = fs::remove_file(&tmp_path);
        return Err(err);
    }

    if let Err(err) = fs::rename(&tmp_path, path) {
        let _ = fs::remove_file(&tmp_path);
        return Err(err)
            .with_context(|| format!("не удалось сохранить файл состояния {}", path.display()));
    }
    Ok(())
}

/// Merge any newly added built-in presets, preserve user edits to existing presets,
/// backfill missing categories on migrated v1.x built-ins, and validate references.
/// Returns `true` if `state` was modified by migration.
pub fn merge_missing_builtins(state: &mut PersistedState) -> bool {
    let original_presets = state.presets.clone();
    let original_active = state.active_preset_id.clone();
    let original_rotation = state.rotation.clone();

    let builtins = builtin_presets();
    let existing = std::mem::take(&mut state.presets);

    // Keep built-ins in canonical order while preserving user edits
    let mut ordered = Vec::with_capacity(builtins.len() + existing.len());
    for builtin in builtins {
        if let Some(mut saved) = existing.iter().find(|p| p.id == builtin.id).cloned() {
            // Migrate unmodified v1.0.0 label "Вайбкожу" -> "Вайбкожу (ChatGPT)"
            if saved.builtin && saved.id == "vibecode" && saved.name == "Вайбкожу" {
                saved.name = builtin.name.clone();
            }
            saved.builtin = true;

            // Backfill missing/empty/"custom" category from factory definitions on v1.x migration
            let needs_category_backfill =
                saved.category.trim().is_empty() || saved.category == "custom";
            if needs_category_backfill {
                saved.category = builtin.category;
                if !saved.favorite && builtin.favorite {
                    saved.favorite = true;
                }
            }

            ordered.push(saved);
        } else {
            ordered.push(builtin);
        }
    }

    // Append custom user presets after built-ins
    for mut preset in existing {
        if !ordered.iter().any(|p| p.id == preset.id) {
            if preset.category.trim().is_empty() {
                preset.category = "custom".to_string();
            }
            ordered.push(preset);
        }
    }

    state.presets = ordered;
    if state.presets.is_empty() {
        state.presets = builtin_presets();
    }
    if !state
        .presets
        .iter()
        .any(|p| p.id == state.active_preset_id)
    {
        if let Some(first) = state.presets.first() {
            state.active_preset_id = first.id.clone();
        }
    }

    // Sanitize rotation settings (drop non-existent IDs & deduplicate)
    let valid_ids: HashSet<&str> = state.presets.iter().map(|p| p.id.as_str()).collect();
    let mut seen = HashSet::new();
    state
        .rotation
        .preset_ids
        .retain(|id| valid_ids.contains(id.as_str()) && seen.insert(id.clone()));
    if state.rotation.interval_minutes == 0 {
        state.rotation.interval_minutes = 15;
    }

    state.presets != original_presets
        || state.active_preset_id != original_active
        || state.rotation != original_rotation
}

fn normalize_imported_category(raw: &str) -> String {
    match raw.trim() {
        "ai" => "ai".to_string(),
        "dev" => "dev".to_string(),
        "vibe" => "vibe".to_string(),
        _ => "custom".to_string(),
    }
}

pub fn export_presets_to_path(path: &Path, presets: &[Preset]) -> Result<usize> {
    if let Some(parent) = path.parent() {
        if !parent.as_os_str().is_empty() {
            fs::create_dir_all(parent).with_context(|| {
                format!(
                    "не удалось создать директорию для экспорта {}",
                    parent.display()
                )
            })?;
        }
    }

    let payload = PresetExportFile {
        version: 2,
        exported_at_unix: unix_now(),
        presets: presets.to_vec(),
    };
    let serialized = serde_json::to_string_pretty(&payload)
        .context("ошибка сериализации пресетов в JSON")?;

    let tmp_name = format!(".vibecord-export-{}.tmp", Uuid::new_v4().simple());
    let tmp_path = match path.parent() {
        Some(parent) if !parent.as_os_str().is_empty() => parent.join(tmp_name),
        _ => PathBuf::from(tmp_name),
    };

    fs::write(&tmp_path, serialized)
        .with_context(|| format!("не удалось записать файл экспорта {}", tmp_path.display()))?;
    if let Err(err) = fs::rename(&tmp_path, path) {
        let _ = fs::remove_file(&tmp_path);
        return Err(err).with_context(|| {
            format!("не удалось сохранить файл экспорта {}", path.display())
        });
    }

    Ok(presets.len())
}

pub fn import_presets_from_path(path: &Path, state: &mut PersistedState) -> Result<usize> {
    if !path.is_file() {
        bail!("файл импорта не найден: {}", path.display());
    }

    let meta = fs::metadata(path)
        .with_context(|| format!("не удалось получить метаданные файла {}", path.display()))?;
    if meta.len() == 0 {
        bail!("файл импорта пуст");
    }
    if meta.len() > MAX_IMPORT_BYTES {
        bail!("файл импорта слишком большой (лимит 5 МБ)");
    }

    let raw = fs::read_to_string(path)
        .with_context(|| format!("не удалось прочитать файл импорта {}", path.display()))?;

    let parsed_presets: Vec<Preset> = if let Ok(envelope) =
        serde_json::from_str::<PresetExportFile>(&raw)
    {
        envelope.presets
    } else if let Ok(list) = serde_json::from_str::<Vec<Preset>>(&raw) {
        list
    } else if let Ok(single) = serde_json::from_str::<Preset>(&raw) {
        vec![single]
    } else {
        bail!("некорректный JSON-формат файла пресетов VibeCord");
    };

    if parsed_presets.is_empty() {
        bail!("файл не содержит ни одного пресета для импорта");
    }

    let mut existing_ids: HashSet<String> = state.presets.iter().map(|p| p.id.clone()).collect();
    let mut imported_count = 0usize;

    for mut preset in parsed_presets {
        // Always assign a fresh unique custom_<uuid> ID so imports never collide with built-ins
        let mut new_id = format!("custom_{}", Uuid::new_v4().simple());
        while existing_ids.contains(&new_id) {
            new_id = format!("custom_{}", Uuid::new_v4().simple());
        }
        existing_ids.insert(new_id.clone());

        preset.id = new_id;
        preset.builtin = false;

        let trimmed_name = preset.name.trim();
        preset.name = if trimmed_name.is_empty() {
            "Импортированный пресет".to_string()
        } else {
            trimmed_name.to_string()
        };
        preset.category = normalize_imported_category(&preset.category);
        if preset.activity.client_id.trim().is_empty() {
            preset.activity.client_id = DEFAULT_CHATGPT_APP_ID.to_string();
        }

        state.presets.push(preset);
        imported_count += 1;
    }

    Ok(imported_count)
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::models::{ActivityConfig, Preset, TimestampMode};
    use tempfile::tempdir;

    #[test]
    fn loads_default_when_file_missing() {
        let dir = tempdir().expect("tempdir");
        let path = dir.path().join("state.json");
        let (state, migrated) = load_state_from_path_with_migration(&path).expect("load default");
        assert!(!migrated);
        assert_eq!(state.active_preset_id, "vibecode");
        assert_eq!(state.presets[0].name, "Вайбкожу (ChatGPT)");
        assert_eq!(state.presets[0].category, "ai");
        assert!(state.presets[0].favorite);
        assert_eq!(state.presets[1].id, "limit_bug");
        assert_eq!(state.presets[1].name, "Жук-лимитоед");
        assert!(state.presets[1].favorite);
        assert_eq!(state.presets[2].id, "antigravity_swarm");
        assert!(state.presets[2].favorite);
        assert_eq!(state.presets[3].id, "gemini_vibe");
        assert!(state.presets[3].favorite);
        assert_eq!(state.presets[4].id, "claude_vibe");
        assert!(state.presets[4].favorite);
        assert_eq!(state.presets.len(), 22);
        assert_eq!(state.settings.accent_theme, "blurple");
        assert!(!state.settings.live_auto_apply);
        assert!(!state.rotation.enabled);
        assert_eq!(state.rotation.interval_minutes, 15);
    }

    #[test]
    fn recovers_from_corrupt_or_truncated_state_json_with_backup() {
        let dir = tempdir().expect("tempdir");
        let path = dir.path().join("state.json");
        let expected_bak = dir.path().join("state.json.corrupt.bak");

        // Case 1: truncated JSON (e.g. power loss mid-write)
        let truncated_payload = r#"{"active_preset_id": "limit_bug", "current_activity": {"client_id":"#;
        fs::write(&path, truncated_payload).expect("write truncated state.json");

        let (recovered, needs_resave) =
            load_state_from_path_with_migration(&path).expect("recover from truncated state.json");
        assert!(needs_resave);
        assert_eq!(recovered.presets.len(), 22);
        assert_eq!(recovered.active_preset_id, "vibecode");
        assert!(expected_bak.exists());
        assert_eq!(
            fs::read_to_string(&expected_bak).expect("read corrupt bak"),
            truncated_payload
        );

        // Save recovered state cleanly and verify reload has no further migration
        save_state_to_path(&path, &recovered).expect("save recovered state");
        let (reloaded, migrated_again) =
            load_state_from_path_with_migration(&path).expect("reload clean state");
        assert!(!migrated_again);
        assert_eq!(reloaded.presets.len(), 22);

        // Case 2: invalid UTF-8 bytes
        let invalid_utf8 = [0xFF_u8, 0xFE, 0x00, 0x7B];
        fs::write(&path, invalid_utf8).expect("write invalid utf8");
        let (recovered_utf8, needs_resave_utf8) =
            load_state_from_path_with_migration(&path).expect("recover from invalid utf8");
        assert!(needs_resave_utf8);
        assert_eq!(recovered_utf8.presets.len(), 22);
        assert_eq!(
            fs::read(&expected_bak).expect("read binary corrupt bak"),
            invalid_utf8
        );
    }

    #[test]
    fn saves_atomically_and_merges_missing_builtins() {
        let dir = tempdir().expect("tempdir");
        let path = dir.path().join("nested").join("state.json");

        let mut custom_state = default_state();
        custom_state.presets = vec![Preset {
            id: "my_custom".to_string(),
            name: "Мой статус".to_string(),
            builtin: false,
            category: "custom".to_string(),
            favorite: true,
            activity: ActivityConfig {
                client_id: "1102935778570547282".to_string(),
                activity_type: 0,
                status_display_type: 2,
                details: "Тест".to_string(),
                state: "Проверка сохранения".to_string(),
                large_image: String::new(),
                large_text: String::new(),
                small_image: String::new(),
                small_text: String::new(),
                timestamp_mode: TimestampMode::None,
                backdate_hours: 1,
                countdown_minutes: 30,
                buttons: vec![],
                party_size: 0,
                party_max: 0,
            },
        }];
        custom_state.active_preset_id = "my_custom".to_string();

        save_state_to_path(&path, &custom_state).expect("save state");
        let (mut reloaded, migrated) =
            load_state_from_path_with_migration(&path).expect("reload state");

        assert!(migrated);
        assert_eq!(reloaded.active_preset_id, "my_custom");
        assert_eq!(reloaded.presets[0].id, "vibecode");
        assert_eq!(reloaded.presets[1].id, "limit_bug");
        assert_eq!(reloaded.presets[2].id, "antigravity_swarm");
        assert_eq!(reloaded.presets[3].id, "gemini_vibe");
        assert!(reloaded.presets.iter().any(|p| p.id == "my_custom"));
        assert!(reloaded.presets.iter().any(|p| p.id == "afk_tea_ceremony"));
        assert!(reloaded.presets.iter().any(|p| p.id == "ranked_tilt"));
        assert_eq!(reloaded.presets.len(), 23);

        // Second pass must be a no-op
        assert!(!merge_missing_builtins(&mut reloaded));
    }

    #[test]
    fn migrates_v1_state_json_preserving_edits_and_backfilling_categories() {
        let dir = tempdir().expect("tempdir");
        let path = dir.path().join("v1_state.json");

        // Realistic v1.0/v1.1 JSON without v2.x fields
        let v1_json = serde_json::json!({
            "active_preset_id": "bugfix",
            "current_activity": {
                "client_id": "1326893434073776181",
                "activity_type": 0,
                "status_display_type": 2,
                "details": "Мой кастомный заголовок багфикса",
                "state": "Тест миграции",
                "large_image": "",
                "large_text": "",
                "small_image": "",
                "small_text": ""
            },
            "presets": [
                {
                    "id": "vibecode",
                    "name": "Вайбкожу",
                    "builtin": true,
                    "activity": {
                        "client_id": "1102935778570547282",
                        "activity_type": 0,
                        "status_display_type": 2,
                        "details": "Вайбкожу (отредактировано юзером)",
                        "state": "Сохранено пользователем",
                        "large_image": "",
                        "large_text": "",
                        "small_image": "",
                        "small_text": ""
                    }
                },
                {
                    "id": "bugfix",
                    "name": "Мой багфикс",
                    "builtin": true,
                    "activity": {
                        "client_id": "1326893434073776181",
                        "activity_type": 0,
                        "status_display_type": 2,
                        "details": "Мой кастомный заголовок багфикса",
                        "state": "Тест миграции",
                        "large_image": "",
                        "large_text": "",
                        "small_image": "",
                        "small_text": ""
                    }
                },
                {
                    "id": "deep_chill",
                    "name": "В глубоком потоке (сплю)",
                    "builtin": true,
                    "activity": {
                        "client_id": "792735245488488458",
                        "activity_type": 3,
                        "status_display_type": 2,
                        "details": "Сплю",
                        "state": "Не будить",
                        "large_image": "",
                        "large_text": "",
                        "small_image": "",
                        "small_text": ""
                    }
                }
            ],
            "settings": {
                "close_to_tray": true,
                "start_minimized": true,
                "auto_connect_on_launch": false,
                "auto_check_updates": true
            }
        });
        fs::write(&path, serde_json::to_string_pretty(&v1_json).expect("json")).expect("write");

        let (mut state, migrated) = load_state_from_path_with_migration(&path).expect("migrate");
        assert!(migrated);
        assert_eq!(state.presets.len(), 22);
        assert_eq!(state.active_preset_id, "bugfix");
        assert_eq!(state.settings.accent_theme, "blurple");
        assert!(state.settings.start_minimized);
        assert!(!state.settings.live_auto_apply);
        assert_eq!(state.rotation.interval_minutes, 15);

        let vibecode = state.presets.iter().find(|p| p.id == "vibecode").expect("vibecode");
        assert_eq!(vibecode.name, "Вайбкожу (ChatGPT)");
        assert_eq!(vibecode.category, "ai");
        assert!(vibecode.favorite);
        assert_eq!(vibecode.activity.details, "Вайбкожу (отредактировано юзером)");

        let limit_bug = state.presets.iter().find(|p| p.id == "limit_bug").expect("limit_bug");
        assert_eq!(limit_bug.name, "Жук-лимитоед");
        assert!(limit_bug.favorite);

        let bugfix = state.presets.iter().find(|p| p.id == "bugfix").expect("bugfix");
        assert_eq!(bugfix.name, "Мой багфикс");
        assert_eq!(bugfix.category, "dev");
        assert_eq!(bugfix.activity.details, "Мой кастомный заголовок багфикса");

        let chill = state.presets.iter().find(|p| p.id == "deep_chill").expect("deep_chill");
        assert_eq!(chill.category, "vibe");

        // Second migration pass reports no changes
        assert!(!merge_missing_builtins(&mut state));
    }

    #[test]
    fn export_and_import_presets_roundtrip_assigns_unique_custom_ids() {
        let dir = tempdir().expect("tempdir");
        let export_path = dir.path().join("presets_backup.json");

        let source_state = default_state();
        let exported_slice = &source_state.presets[..3];
        let exported_count =
            export_presets_to_path(&export_path, exported_slice).expect("export presets");
        assert_eq!(exported_count, 3);

        let mut target_state = default_state();
        let before_len = target_state.presets.len();
        let imported_count =
            import_presets_from_path(&export_path, &mut target_state).expect("import presets");
        assert_eq!(imported_count, 3);
        assert_eq!(target_state.presets.len(), before_len + 3);

        let newly_imported = &target_state.presets[before_len..];
        let mut seen_ids = HashSet::new();
        for (orig, imp) in exported_slice.iter().zip(newly_imported.iter()) {
            assert!(imp.id.starts_with("custom_"));
            assert_ne!(imp.id, orig.id);
            assert!(seen_ids.insert(imp.id.clone()));
            assert!(!imp.builtin);
            assert_eq!(imp.name, orig.name);
            assert_eq!(imp.category, orig.category);
            assert_eq!(imp.activity, orig.activity);
        }

        // Invalid JSON is rejected cleanly
        let bad_path = dir.path().join("bad.json");
        fs::write(&bad_path, "{ not valid json").expect("write bad json");
        assert!(import_presets_from_path(&bad_path, &mut target_state).is_err());

        // Empty array is rejected cleanly
        let empty_path = dir.path().join("empty.json");
        fs::write(&empty_path, "[]").expect("write empty array");
        assert!(import_presets_from_path(&empty_path, &mut target_state).is_err());
    }
}
