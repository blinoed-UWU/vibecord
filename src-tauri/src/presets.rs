use crate::models::{ActivityButton, ActivityConfig, AppSettings, PersistedState, Preset, TimestampMode};

pub const PRESET_BASE_URL: &str =
    "https://raw.githubusercontent.com/blinoed-UWU/vibecord/main/assets/presets";

pub const DEFAULT_CHATGPT_APP_ID: &str = "1102935778570547282";
pub const DEFAULT_CLAUDE_APP_ID: &str = "1326893434073776181";
pub const DEFAULT_VSCODE_APP_ID: &str = "383226320970055681";
pub const DEFAULT_GITHUB_APP_ID: &str = "607587875122446359";
pub const DEFAULT_STACKOVERFLOW_APP_ID: &str = "610123745033584651";
pub const DEFAULT_PREMID_APP_ID: &str = "792735245488488458";

pub fn builtin_presets() -> Vec<Preset> {
    vec![
        Preset {
            id: "vibecode".to_string(),
            name: "Вайбкожу".to_string(),
            builtin: true,
            activity: ActivityConfig {
                client_id: DEFAULT_CHATGPT_APP_ID.to_string(),
                activity_type: 0,
                status_display_type: 2,
                details: "Вайбкожу".to_string(),
                state: "Занимаюсь максимально тяжелой деятельностью по написанию \"сделай красиво\" в чат гпт".to_string(),
                large_image: format!("{PRESET_BASE_URL}/vibecode.png"),
                large_text: "Senior Prompt Architect".to_string(),
                small_image: format!("{PRESET_BASE_URL}/badge_fire.png"),
                small_text: "Ctrl+C -> Ctrl+V -> Прод".to_string(),
                timestamp_mode: TimestampMode::Elapsed,
                backdate_hours: 4,
                countdown_minutes: 60,
                buttons: vec![ActivityButton {
                    label: "Сделано в VibeCord".to_string(),
                    url: "https://github.com/blinoed-UWU/vibecord".to_string(),
                }],
            },
        },
        Preset {
            id: "bugfix".to_string(),
            name: "Чинил 1 баг — создал 14".to_string(),
            builtin: true,
            activity: ActivityConfig {
                client_id: DEFAULT_CLAUDE_APP_ID.to_string(),
                activity_type: 0,
                status_display_type: 2,
                details: "Чинил 1 баг — создал 14 новых".to_string(),
                state: "Пишу нейросети «не работает, переделай без ошибок пж» уже 4-й час".to_string(),
                large_image: format!("{PRESET_BASE_URL}/bugfix.png"),
                large_text: "Компилируется — значит работает".to_string(),
                small_image: format!("{PRESET_BASE_URL}/badge_skull.png"),
                small_text: "git push --force".to_string(),
                timestamp_mode: TimestampMode::CustomBackdate,
                backdate_hours: 4,
                countdown_minutes: 60,
                buttons: vec![],
            },
        },
        Preset {
            id: "friday_deploy".to_string(),
            name: "Деплой в пятницу 23:59".to_string(),
            builtin: true,
            activity: ActivityConfig {
                client_id: DEFAULT_GITHUB_APP_ID.to_string(),
                activity_type: 5,
                status_display_type: 2,
                details: "Деплою в прод в пятницу 23:59".to_string(),
                state: "Тесты для слабых, бэкапы для трусов — полет нормальный".to_string(),
                large_image: format!("{PRESET_BASE_URL}/deploy.png"),
                large_text: "Сервер горит, зато красиво".to_string(),
                small_image: format!("{PRESET_BASE_URL}/badge_fire.png"),
                small_text: "Прод в огне".to_string(),
                timestamp_mode: TimestampMode::Elapsed,
                backdate_hours: 1,
                countdown_minutes: 15,
                buttons: vec![],
            },
        },
        Preset {
            id: "senior_architect".to_string(),
            name: "Думаю над архитектурой".to_string(),
            builtin: true,
            activity: ActivityConfig {
                client_id: DEFAULT_VSCODE_APP_ID.to_string(),
                activity_type: 0,
                status_display_type: 2,
                details: "Думаю над архитектурой".to_string(),
                state: "Открыл IDE, подвигал вкладки туда-сюда, устал, пошел за чаем".to_string(),
                large_image: format!("{PRESET_BASE_URL}/architect.png"),
                large_text: "Умный вид: 100%".to_string(),
                small_image: format!("{PRESET_BASE_URL}/badge_coffee.png"),
                small_text: "Перерыв на кофе".to_string(),
                timestamp_mode: TimestampMode::Elapsed,
                backdate_hours: 2,
                countdown_minutes: 45,
                buttons: vec![],
            },
        },
        Preset {
            id: "deep_chill".to_string(),
            name: "В глубоком потоке (сплю)".to_string(),
            builtin: true,
            activity: ActivityConfig {
                client_id: DEFAULT_PREMID_APP_ID.to_string(),
                activity_type: 3,
                status_display_type: 2,
                details: "В глубоком потоке (сплю)".to_string(),
                state: "Не пинговать без мемов и предложений о повышении".to_string(),
                large_image: format!("{PRESET_BASE_URL}/chill.png"),
                large_text: "Режим энергосбережения".to_string(),
                small_image: String::new(),
                small_text: String::new(),
                timestamp_mode: TimestampMode::Elapsed,
                backdate_hours: 8,
                countdown_minutes: 60,
                buttons: vec![],
            },
        },
        Preset {
            id: "exit_vim".to_string(),
            name: "Гуглю как выйти из Vim".to_string(),
            builtin: true,
            activity: ActivityConfig {
                client_id: DEFAULT_STACKOVERFLOW_APP_ID.to_string(),
                activity_type: 2,
                status_display_type: 2,
                details: "Ищу тред 2011 года без ответа".to_string(),
                state: "Кто ты, DenverCoder9, и что ты все-таки увидел?!".to_string(),
                large_image: format!("{PRESET_BASE_URL}/vim.png"),
                large_text: ":q! не помогает".to_string(),
                small_image: String::new(),
                small_text: String::new(),
                timestamp_mode: TimestampMode::CustomBackdate,
                backdate_hours: 12,
                countdown_minutes: 60,
                buttons: vec![],
            },
        },
    ]
}

pub fn default_state() -> PersistedState {
    let presets = builtin_presets();
    let first = presets[0].clone();
    PersistedState {
        active_preset_id: first.id,
        current_activity: first.activity,
        presets,
        settings: AppSettings::default(),
    }
}
