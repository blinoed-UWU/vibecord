use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Default, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum TimestampMode {
    None,
    #[default]
    Elapsed,
    CustomBackdate,
    Countdown,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq, Default)]
pub struct ActivityButton {
    pub label: String,
    pub url: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct ActivityConfig {
    pub client_id: String,
    /// Discord activity type: 0 = Playing, 2 = Listening, 3 = Watching, 5 = Competing
    pub activity_type: u8,
    /// Discord status_display_type: 0 = App Name, 1 = State, 2 = Details
    pub status_display_type: u8,
    pub details: String,
    pub state: String,
    pub large_image: String,
    pub large_text: String,
    pub small_image: String,
    pub small_text: String,
    #[serde(default)]
    pub timestamp_mode: TimestampMode,
    /// Hours ago when timestamp_mode == CustomBackdate
    #[serde(default = "default_backdate_hours")]
    pub backdate_hours: u32,
    /// Minutes remaining when timestamp_mode == Countdown
    #[serde(default = "default_countdown_minutes")]
    pub countdown_minutes: u32,
    #[serde(default)]
    pub buttons: Vec<ActivityButton>,
}

fn default_backdate_hours() -> u32 {
    4
}

fn default_countdown_minutes() -> u32 {
    60
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct Preset {
    pub id: String,
    pub name: String,
    pub builtin: bool,
    pub activity: ActivityConfig,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct AppSettings {
    pub close_to_tray: bool,
    pub start_minimized: bool,
    pub auto_connect_on_launch: bool,
    pub auto_check_updates: bool,
}

impl Default for AppSettings {
    fn default() -> Self {
        Self {
            close_to_tray: true,
            start_minimized: false,
            auto_connect_on_launch: true,
            auto_check_updates: true,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct PersistedState {
    pub active_preset_id: String,
    pub current_activity: ActivityConfig,
    pub presets: Vec<Preset>,
    pub settings: AppSettings,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct DiscordUser {
    pub id: String,
    pub username: String,
    pub global_name: Option<String>,
    pub avatar_url: Option<String>,
}

#[derive(Debug, Clone, Default, Serialize, Deserialize, PartialEq, Eq)]
#[serde(tag = "kind", rename_all = "snake_case")]
pub enum RpcConnectionStatus {
    #[default]
    Idle,
    Connecting,
    Connected {
        user: Option<DiscordUser>,
        since_unix: u64,
        client_id: String,
    },
    Reconnecting {
        attempt: u32,
        last_error: String,
    },
    Error {
        message: String,
    },
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct DiscordAppLookup {
    pub id: String,
    pub name: String,
    pub icon_url: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct UpdateCheckResult {
    pub current_version: String,
    pub latest_version: String,
    pub update_available: bool,
    pub release_name: String,
    pub release_notes: String,
    pub published_at: Option<String>,
    pub html_url: String,
    pub asset_name: Option<String>,
    pub asset_url: Option<String>,
    pub asset_size: Option<u64>,
    pub checksums_url: Option<String>,
    pub can_self_update: bool,
    pub self_update_hint: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct UpdateProgressEvent {
    pub stage: String,
    pub downloaded_bytes: u64,
    pub total_bytes: Option<u64>,
    pub percent: u8,
    pub message: String,
}
