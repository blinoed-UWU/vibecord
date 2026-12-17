use std::fs;
use std::path::{Path, PathBuf};

use anyhow::{Context, Result};

use crate::models::PersistedState;
use crate::presets::{builtin_presets, default_state};

const APP_DIR_NAME: &str = "vibecord";
const STATE_FILE_NAME: &str = "state.json";

pub fn default_state_path() -> Result<PathBuf> {
    let base = dirs::config_dir().context("не удалось определить директорию конфигурации ОС")?;
    Ok(base.join(APP_DIR_NAME).join(STATE_FILE_NAME))
}

pub fn load_state_from_path(path: &Path) -> Result<PersistedState> {
    if !path.exists() {
        return Ok(default_state());
    }

    let raw = fs::read_to_string(path)
        .with_context(|| format!("не удалось прочитать файл состояния {}", path.display()))?;
    let mut loaded: PersistedState = serde_json::from_str(&raw)
        .with_context(|| format!("поврежден JSON файла состояния {}", path.display()))?;

    merge_missing_builtins(&mut loaded);
    Ok(loaded)
}

pub fn save_state_to_path(path: &Path, state: &PersistedState) -> Result<()> {
    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent).with_context(|| {
            format!(
                "не удалось создать директорию конфигурации {}",
                parent.display()
            )
        })?;
    }

    let tmp_path = path.with_extension("json.tmp");
    let serialized = serde_json::to_string_pretty(state).context("ошибка сериализации состояния")?;
    fs::write(&tmp_path, serialized)
        .with_context(|| format!("не удалось записать временный файл {}", tmp_path.display()))?;
    fs::rename(&tmp_path, path)
        .with_context(|| format!("не удалось сохранить файл состояния {}", path.display()))?;
    Ok(())
}

pub fn merge_missing_builtins(state: &mut PersistedState) {
    let builtins = builtin_presets();
    let existing = std::mem::take(&mut state.presets);

    // Keep built-ins in canonical order (ChatGPT, Gemini, Claude, ...) while preserving user edits
    let mut ordered = Vec::with_capacity(builtins.len() + existing.len());
    for builtin in builtins {
        if let Some(mut saved) = existing.iter().find(|p| p.id == builtin.id).cloned() {
            // Migrate unmodified v1.0.0 label "Вайбкожу" -> "Вайбкожу (ChatGPT)" for clarity next to Gemini & Claude
            if saved.builtin && saved.id == "vibecode" && saved.name == "Вайбкожу" {
                saved.name = builtin.name;
            }
            ordered.push(saved);
        } else {
            ordered.push(builtin);
        }
    }

    // Append custom user presets after built-ins
    for preset in existing {
        if !ordered.iter().any(|p| p.id == preset.id) {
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
        state.active_preset_id = state.presets[0].id.clone();
    }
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
        let state = load_state_from_path(&path).expect("load default");
        assert_eq!(state.active_preset_id, "vibecode");
        assert_eq!(state.presets[0].name, "Вайбкожу (ChatGPT)");
        assert_eq!(state.presets[1].id, "gemini_vibe");
        assert_eq!(state.presets[2].id, "claude_vibe");
        assert_eq!(state.presets.len(), 8);
    }

    #[test]
    fn saves_atomically_and_merges_missing_builtins() {
        let dir = tempdir().expect("tempdir");
        let path = dir.path().join("nested").join("state.json");

        let mut custom_state = default_state();
        // Keep only a single custom preset to verify merge restores built-ins in canonical order
        custom_state.presets = vec![Preset {
            id: "my_custom".to_string(),
            name: "Мой статус".to_string(),
            builtin: false,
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
            },
        }];
        custom_state.active_preset_id = "my_custom".to_string();

        save_state_to_path(&path, &custom_state).expect("save state");
        let reloaded = load_state_from_path(&path).expect("reload state");

        assert_eq!(reloaded.active_preset_id, "my_custom");
        assert_eq!(reloaded.presets[0].id, "vibecode");
        assert_eq!(reloaded.presets[1].id, "gemini_vibe");
        assert_eq!(reloaded.presets[2].id, "claude_vibe");
        assert!(reloaded.presets.iter().any(|p| p.id == "my_custom"));
        assert!(reloaded.presets.iter().any(|p| p.id == "bugfix"));
        assert_eq!(reloaded.presets.len(), 9);
    }
}
