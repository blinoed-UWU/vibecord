use crate::models::{
    ActivityButton, ActivityConfig, AppSettings, PersistedState, Preset, RotationConfig,
    TimestampMode,
};

pub const PRESET_BASE_URL: &str =
    "https://raw.githubusercontent.com/blinoed-UWU/vibecord/main/assets/presets";

pub const DEFAULT_CHATGPT_APP_ID: &str = "1102935778570547282";
pub const DEFAULT_GEMINI_AISTUDIO_APP_ID: &str = "1412019269562269769";
pub const DEFAULT_GEMINI_WEB_APP_ID: &str = "1209550314987061258";
pub const DEFAULT_CLAUDE_APP_ID: &str = "1326893434073776181";
pub const DEFAULT_VSCODE_APP_ID: &str = "383226320970055681";
pub const DEFAULT_GITHUB_APP_ID: &str = "607587875122446359";
pub const DEFAULT_STACKOVERFLOW_APP_ID: &str = "610123745033584651";
pub const DEFAULT_PREMID_APP_ID: &str = "792735245488488458";

fn vibecord_promo_button() -> Vec<ActivityButton> {
    vec![ActivityButton {
        label: "Сделано в VibeCord".to_string(),
        url: "https://github.com/blinoed-UWU/vibecord".to_string(),
    }]
}

pub fn builtin_presets() -> Vec<Preset> {
    vec![
        // ==================== AI (7) ====================
        Preset {
            id: "vibecode".to_string(),
            name: "Вайбкожу (ChatGPT)".to_string(),
            builtin: true,
            category: "ai".to_string(),
            favorite: true,
            activity: ActivityConfig {
                client_id: DEFAULT_CHATGPT_APP_ID.to_string(),
                activity_type: 0,
                status_display_type: 2,
                details: "Вайбкожу".to_string(),
                state: "Занимаюсь максимально тяжелой деятельностью по написанию \"сделай красиво\" в чат гпт".to_string(),
                large_image: format!("{PRESET_BASE_URL}/vibecode.png"),
                large_text: "Senior ChatGPT Prompt Architect".to_string(),
                small_image: format!("{PRESET_BASE_URL}/badge_fire.png"),
                small_text: "Ctrl+C -> Ctrl+V -> Прод".to_string(),
                timestamp_mode: TimestampMode::Elapsed,
                backdate_hours: 4,
                countdown_minutes: 60,
                buttons: vibecord_promo_button(),
                party_size: 0,
                party_max: 0,
            },
        },
        Preset {
            id: "limit_bug".to_string(),
            name: "Жук-лимитоед".to_string(),
            builtin: true,
            category: "ai".to_string(),
            favorite: true,
            activity: ActivityConfig {
                client_id: DEFAULT_GEMINI_AISTUDIO_APP_ID.to_string(),
                activity_type: 0,
                status_display_type: 2,
                details: "Молю жука-лимитоеда не съедать мои лимиты".to_string(),
                state: "Осталось 3% квоты до ресета, дышу через раз и пишу промпт одним словом".to_string(),
                large_image: format!("{PRESET_BASE_URL}/limit_bug.png"),
                large_text: "Квота на исходе: 3%".to_string(),
                small_image: format!("{PRESET_BASE_URL}/badge_quota.png"),
                small_text: "Жук-лимитоед рядом".to_string(),
                timestamp_mode: TimestampMode::Elapsed,
                backdate_hours: 4,
                countdown_minutes: 60,
                buttons: vibecord_promo_button(),
                party_size: 0,
                party_max: 0,
            },
        },
        Preset {
            id: "antigravity_swarm".to_string(),
            name: "Рой агентов (я в душ)".to_string(),
            builtin: true,
            category: "ai".to_string(),
            favorite: true,
            activity: ActivityConfig {
                client_id: DEFAULT_GEMINI_AISTUDIO_APP_ID.to_string(),
                activity_type: 0,
                status_display_type: 2,
                details: "Запустил /swarm и ушел в душ".to_string(),
                state: "Пять нейросетей спорят об архитектуре, пока я мою голову".to_string(),
                large_image: format!("{PRESET_BASE_URL}/swarm_agents.png"),
                large_text: "5 агентов в рое · Я в душе".to_string(),
                small_image: format!("{PRESET_BASE_URL}/badge_ai.png"),
                small_text: "Multi-Agent Swarm".to_string(),
                timestamp_mode: TimestampMode::Elapsed,
                backdate_hours: 2,
                countdown_minutes: 60,
                buttons: vibecord_promo_button(),
                party_size: 5,
                party_max: 5,
            },
        },
        Preset {
            id: "gemini_vibe".to_string(),
            name: "Вайбкожу (Gemini)".to_string(),
            builtin: true,
            category: "ai".to_string(),
            favorite: true,
            activity: ActivityConfig {
                client_id: DEFAULT_GEMINI_AISTUDIO_APP_ID.to_string(),
                activity_type: 0,
                status_display_type: 2,
                details: "Вайбкожу в Gemini".to_string(),
                state: "Залил весь проект на 2 миллиона токенов в контекст и пишу «сделай чтобы работало»".to_string(),
                large_image: format!("{PRESET_BASE_URL}/gemini.png"),
                large_text: "Контекст: 2 000 000 токенов".to_string(),
                small_image: format!("{PRESET_BASE_URL}/badge_ai.png"),
                small_text: "Google Gemini".to_string(),
                timestamp_mode: TimestampMode::Elapsed,
                backdate_hours: 3,
                countdown_minutes: 60,
                buttons: vibecord_promo_button(),
                party_size: 0,
                party_max: 0,
            },
        },
        Preset {
            id: "claude_vibe".to_string(),
            name: "Вайбкожу (Claude)".to_string(),
            builtin: true,
            category: "ai".to_string(),
            favorite: true,
            activity: ActivityConfig {
                client_id: DEFAULT_CLAUDE_APP_ID.to_string(),
                activity_type: 0,
                status_display_type: 2,
                details: "Вайбкожу в Claude".to_string(),
                state: "Убеждаю Клода переписать весь проект с нуля за один промпт без единого бага".to_string(),
                large_image: format!("{PRESET_BASE_URL}/claude.png"),
                large_text: "Zero-Shot Full Rewrite".to_string(),
                small_image: format!("{PRESET_BASE_URL}/badge_coffee.png"),
                small_text: "Anthropic Claude".to_string(),
                timestamp_mode: TimestampMode::Elapsed,
                backdate_hours: 2,
                countdown_minutes: 60,
                buttons: vibecord_promo_button(),
                party_size: 0,
                party_max: 0,
            },
        },
        Preset {
            id: "cursor_tab".to_string(),
            name: "Нажимаю Tab на скорости света".to_string(),
            builtin: true,
            category: "ai".to_string(),
            favorite: false,
            activity: ActivityConfig {
                client_id: DEFAULT_VSCODE_APP_ID.to_string(),
                activity_type: 0,
                status_display_type: 2,
                details: "Нажимаю Tab в ИИ-редакторе".to_string(),
                state: "Не читал ни строчки кода, но автодополнение выглядит слишком умно".to_string(),
                large_image: format!("{PRESET_BASE_URL}/cursor_tab.png"),
                large_text: "Tab -> Enter -> Прод".to_string(),
                small_image: format!("{PRESET_BASE_URL}/badge_ai.png"),
                small_text: "AI Autocomplete".to_string(),
                timestamp_mode: TimestampMode::Elapsed,
                backdate_hours: 2,
                countdown_minutes: 60,
                buttons: vec![],
                party_size: 0,
                party_max: 0,
            },
        },
        Preset {
            id: "token_millionaire".to_string(),
            name: "Сжигаю токены".to_string(),
            builtin: true,
            category: "ai".to_string(),
            favorite: false,
            activity: ActivityConfig {
                client_id: DEFAULT_CLAUDE_APP_ID.to_string(),
                activity_type: 0,
                status_display_type: 2,
                details: "Контекст 2M токенов — полет дорогой".to_string(),
                state: "Скинул нейросети один лог ошибки размером с «Войну и мир»".to_string(),
                large_image: format!("{PRESET_BASE_URL}/tokens_burn.png"),
                large_text: "Токены горят синим пламенем".to_string(),
                small_image: format!("{PRESET_BASE_URL}/badge_fire.png"),
                small_text: "2 000 000 токенов".to_string(),
                timestamp_mode: TimestampMode::Elapsed,
                backdate_hours: 2,
                countdown_minutes: 60,
                buttons: vec![],
                party_size: 0,
                party_max: 0,
            },
        },
        // ==================== DEV (9) ====================
        Preset {
            id: "bugfix".to_string(),
            name: "Чинил 1 баг — создал 14".to_string(),
            builtin: true,
            category: "dev".to_string(),
            favorite: false,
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
                party_size: 0,
                party_max: 0,
            },
        },
        Preset {
            id: "prod_works_dont_touch".to_string(),
            name: "Работает — не трогай".to_string(),
            builtin: true,
            category: "dev".to_string(),
            favorite: false,
            activity: ActivityConfig {
                client_id: DEFAULT_VSCODE_APP_ID.to_string(),
                activity_type: 0,
                status_display_type: 2,
                details: "Код держится на костыле 2019 года".to_string(),
                state: "Удалил один комментарий — упала авторизация, вернул обратно".to_string(),
                large_image: format!("{PRESET_BASE_URL}/duct_tape.png"),
                large_text: "Не дышать на легаси".to_string(),
                small_image: format!("{PRESET_BASE_URL}/badge_skull.png"),
                small_text: "Костыль 2019".to_string(),
                timestamp_mode: TimestampMode::Elapsed,
                backdate_hours: 4,
                countdown_minutes: 60,
                buttons: vec![],
                party_size: 0,
                party_max: 0,
            },
        },
        Preset {
            id: "git_blame_me".to_string(),
            name: "Сделал git blame — это я".to_string(),
            builtin: true,
            category: "dev".to_string(),
            favorite: false,
            activity: ActivityConfig {
                client_id: DEFAULT_GITHUB_APP_ID.to_string(),
                activity_type: 0,
                status_display_type: 2,
                details: "Ищу кто написал этот ужасный код".to_string(),
                state: "Открыл git blame, увидел свой ник месяц назад и молча закрыл IDE".to_string(),
                large_image: format!("{PRESET_BASE_URL}/git_blame.png"),
                large_text: "git blame -> это я".to_string(),
                small_image: format!("{PRESET_BASE_URL}/badge_skull.png"),
                small_text: "Автор найден".to_string(),
                timestamp_mode: TimestampMode::Elapsed,
                backdate_hours: 2,
                countdown_minutes: 60,
                buttons: vec![],
                party_size: 0,
                party_max: 0,
            },
        },
        Preset {
            id: "stackoverflow_copy".to_string(),
            name: "Сеньор Копипастер".to_string(),
            builtin: true,
            category: "dev".to_string(),
            favorite: false,
            activity: ActivityConfig {
                client_id: DEFAULT_STACKOVERFLOW_APP_ID.to_string(),
                activity_type: 0,
                status_display_type: 2,
                details: "Интегрирую ответы со Stack Overflow".to_string(),
                state: "Не понимаю почему это работает, но тесты зеленые — пушу в прод".to_string(),
                large_image: format!("{PRESET_BASE_URL}/copypaste.png"),
                large_text: "Ctrl+C · Ctrl+V · Готово".to_string(),
                small_image: format!("{PRESET_BASE_URL}/badge_fire.png"),
                small_text: "Stack Overflow Driven".to_string(),
                timestamp_mode: TimestampMode::Elapsed,
                backdate_hours: 3,
                countdown_minutes: 60,
                buttons: vec![],
                party_size: 0,
                party_max: 0,
            },
        },
        Preset {
            id: "friday_deploy".to_string(),
            name: "Деплой в пятницу 23:59".to_string(),
            builtin: true,
            category: "dev".to_string(),
            favorite: false,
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
                party_size: 0,
                party_max: 0,
            },
        },
        Preset {
            id: "senior_architect".to_string(),
            name: "Думаю над архитектурой".to_string(),
            builtin: true,
            category: "dev".to_string(),
            favorite: false,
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
                party_size: 0,
                party_max: 0,
            },
        },
        Preset {
            id: "compiling_rust".to_string(),
            name: "Компилирую Rust".to_string(),
            builtin: true,
            category: "dev".to_string(),
            favorite: false,
            activity: ActivityConfig {
                client_id: DEFAULT_GITHUB_APP_ID.to_string(),
                activity_type: 0,
                status_display_type: 2,
                details: "Жду cargo build --release".to_string(),
                state: "Компилятор ругается на borrow checker, а я пью чай с видом сеньора".to_string(),
                large_image: format!("{PRESET_BASE_URL}/rust_build.png"),
                large_text: "Compiling 412 crates...".to_string(),
                small_image: format!("{PRESET_BASE_URL}/badge_coffee.png"),
                small_text: "Borrow Checker".to_string(),
                timestamp_mode: TimestampMode::Elapsed,
                backdate_hours: 1,
                countdown_minutes: 30,
                buttons: vec![],
                party_size: 0,
                party_max: 0,
            },
        },
        Preset {
            id: "meeting_survive".to_string(),
            name: "На созвоне (микро выкл)".to_string(),
            builtin: true,
            category: "dev".to_string(),
            favorite: false,
            activity: ActivityConfig {
                client_id: DEFAULT_PREMID_APP_ID.to_string(),
                activity_type: 2,
                status_display_type: 2,
                details: "На важном созвоне (без камеры)".to_string(),
                state: "Киваю с умным видом и раз в 20 минут говорю «да, звучит логично»".to_string(),
                large_image: format!("{PRESET_BASE_URL}/meeting.png"),
                large_text: "Микрофон выключен · Камера выкл".to_string(),
                small_image: format!("{PRESET_BASE_URL}/badge_moon.png"),
                small_text: "Режим созвона".to_string(),
                timestamp_mode: TimestampMode::Elapsed,
                backdate_hours: 1,
                countdown_minutes: 60,
                buttons: vec![],
                party_size: 1,
                party_max: 12,
            },
        },
        Preset {
            id: "exit_vim".to_string(),
            name: "Гуглю как выйти из Vim".to_string(),
            builtin: true,
            category: "dev".to_string(),
            favorite: false,
            activity: ActivityConfig {
                client_id: DEFAULT_STACKOVERFLOW_APP_ID.to_string(),
                activity_type: 2,
                status_display_type: 2,
                details: "Ищу тред 2011 года без ответа".to_string(),
                state: "Кто ты, DenverCoder9, и что ты все-таки увидел?!".to_string(),
                large_image: format!("{PRESET_BASE_URL}/vim.png"),
                large_text: ":q! не помогает".to_string(),
                small_image: format!("{PRESET_BASE_URL}/badge_skull.png"),
                small_text: "Застрял в Vim".to_string(),
                timestamp_mode: TimestampMode::CustomBackdate,
                backdate_hours: 12,
                countdown_minutes: 60,
                buttons: vec![],
                party_size: 0,
                party_max: 0,
            },
        },
        // ==================== VIBE (6) ====================
        Preset {
            id: "deep_chill".to_string(),
            name: "В глубоком потоке (сплю)".to_string(),
            builtin: true,
            category: "vibe".to_string(),
            favorite: false,
            activity: ActivityConfig {
                client_id: DEFAULT_PREMID_APP_ID.to_string(),
                activity_type: 3,
                status_display_type: 2,
                details: "В глубоком потоке (сплю)".to_string(),
                state: "Не пинговать без мемов и предложений о повышении".to_string(),
                large_image: format!("{PRESET_BASE_URL}/chill.png"),
                large_text: "Режим энергосбережения".to_string(),
                small_image: format!("{PRESET_BASE_URL}/badge_moon.png"),
                small_text: "Не беспокоить".to_string(),
                timestamp_mode: TimestampMode::Elapsed,
                backdate_hours: 8,
                countdown_minutes: 60,
                buttons: vec![],
                party_size: 0,
                party_max: 0,
            },
        },
        Preset {
            id: "shower_debugger".to_string(),
            name: "Дебажу в душе".to_string(),
            builtin: true,
            category: "vibe".to_string(),
            favorite: false,
            activity: ActivityConfig {
                client_id: DEFAULT_PREMID_APP_ID.to_string(),
                activity_type: 3,
                status_display_type: 2,
                details: "Генерирую архитектуру в душе".to_string(),
                state: "За 5 минут под водой нашел баг, который искал весь день за монитором".to_string(),
                large_image: format!("{PRESET_BASE_URL}/shower_debug.png"),
                large_text: "Лучший дебаггер — горячий душ".to_string(),
                small_image: format!("{PRESET_BASE_URL}/badge_moon.png"),
                small_text: "Эврика!".to_string(),
                timestamp_mode: TimestampMode::Elapsed,
                backdate_hours: 1,
                countdown_minutes: 60,
                buttons: vec![],
                party_size: 0,
                party_max: 0,
            },
        },
        Preset {
            id: "afk_tea_ceremony".to_string(),
            name: "Ушел заваривать чай".to_string(),
            builtin: true,
            category: "vibe".to_string(),
            favorite: false,
            activity: ActivityConfig {
                client_id: DEFAULT_PREMID_APP_ID.to_string(),
                activity_type: 3,
                status_display_type: 2,
                details: "Стратегический перерыв на чай".to_string(),
                state: "Вернусь через 5 минут (на самом деле через два часа)".to_string(),
                large_image: format!("{PRESET_BASE_URL}/tea_afk.png"),
                large_text: "5 минут = 2 часа".to_string(),
                small_image: format!("{PRESET_BASE_URL}/badge_coffee.png"),
                small_text: "Чайная церемония".to_string(),
                timestamp_mode: TimestampMode::Elapsed,
                backdate_hours: 2,
                countdown_minutes: 60,
                buttons: vec![],
                party_size: 0,
                party_max: 0,
            },
        },
        Preset {
            id: "night_lofi".to_string(),
            name: "Ночной кодинг под Lo-Fi".to_string(),
            builtin: true,
            category: "vibe".to_string(),
            favorite: false,
            activity: ActivityConfig {
                client_id: DEFAULT_PREMID_APP_ID.to_string(),
                activity_type: 2,
                status_display_type: 2,
                details: "Ночной поток · 03:17".to_string(),
                state: "Темная тема, дождь за окном и кофе, который уже давно остыл".to_string(),
                large_image: format!("{PRESET_BASE_URL}/lofi.png"),
                large_text: "Lo-Fi Beats to Refactor To".to_string(),
                small_image: format!("{PRESET_BASE_URL}/badge_moon.png"),
                small_text: "Ночная смена".to_string(),
                timestamp_mode: TimestampMode::Elapsed,
                backdate_hours: 3,
                countdown_minutes: 60,
                buttons: vec![],
                party_size: 0,
                party_max: 0,
            },
        },
        Preset {
            id: "linux_rice".to_string(),
            name: "Райсю Linux (сломал конфиг)".to_string(),
            builtin: true,
            category: "vibe".to_string(),
            favorite: false,
            activity: ActivityConfig {
                client_id: DEFAULT_GITHUB_APP_ID.to_string(),
                activity_type: 0,
                status_display_type: 2,
                details: "Райсю Arch / CachyOS".to_string(),
                state: "Хотел поменять шрифт на 1 пиксель — случайно пересобрал ядро".to_string(),
                large_image: format!("{PRESET_BASE_URL}/linux_rice.png"),
                large_text: "i use arch btw".to_string(),
                small_image: format!("{PRESET_BASE_URL}/badge_linux.png"),
                small_text: "Linux Rice".to_string(),
                timestamp_mode: TimestampMode::Elapsed,
                backdate_hours: 2,
                countdown_minutes: 60,
                buttons: vec![],
                party_size: 0,
                party_max: 0,
            },
        },
        Preset {
            id: "ranked_tilt".to_string(),
            name: "Последняя катка до победы".to_string(),
            builtin: true,
            category: "vibe".to_string(),
            favorite: false,
            activity: ActivityConfig {
                client_id: DEFAULT_PREMID_APP_ID.to_string(),
                activity_type: 5,
                status_display_type: 2,
                details: "Последняя катка перед сном".to_string(),
                state: "Сказал «до одной победы» в 22:00 — на часах уже 04:40".to_string(),
                large_image: format!("{PRESET_BASE_URL}/gaming.png"),
                large_text: "Точно последняя".to_string(),
                small_image: format!("{PRESET_BASE_URL}/badge_fire.png"),
                small_text: "Рейтинг горит".to_string(),
                timestamp_mode: TimestampMode::CustomBackdate,
                backdate_hours: 6,
                countdown_minutes: 60,
                buttons: vec![],
                party_size: 1,
                party_max: 5,
            },
        },
    ]
}

pub fn default_state() -> PersistedState {
    let presets = builtin_presets();
    let (active_preset_id, current_activity) = match presets.first() {
        Some(first) => (first.id.clone(), first.activity.clone()),
        None => (
            "vibecode".to_string(),
            ActivityConfig {
                client_id: DEFAULT_CHATGPT_APP_ID.to_string(),
                activity_type: 0,
                status_display_type: 2,
                details: "Вайбкожу".to_string(),
                state: String::new(),
                large_image: String::new(),
                large_text: String::new(),
                small_image: String::new(),
                small_text: String::new(),
                timestamp_mode: TimestampMode::Elapsed,
                backdate_hours: 4,
                countdown_minutes: 60,
                buttons: vec![],
                party_size: 0,
                party_max: 0,
            },
        ),
    };

    PersistedState {
        active_preset_id,
        current_activity,
        presets,
        settings: AppSettings::default(),
        rotation: RotationConfig::default(),
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::discord_rpc::validate_client_id;
    use std::collections::HashSet;

    #[test]
    fn has_22_valid_categorized_builtin_presets_with_limit_bug_at_index_1() {
        let presets = builtin_presets();
        assert_eq!(presets.len(), 22);

        assert_eq!(presets[0].id, "vibecode");
        assert_eq!(presets[1].id, "limit_bug");
        assert_eq!(presets[1].name, "Жук-лимитоед");
        assert_eq!(presets[1].category, "ai");
        assert!(presets[1].favorite);
        assert_eq!(
            presets[1].activity.details,
            "Молю жука-лимитоеда не съедать мои лимиты"
        );
        assert!(presets[1].activity.large_image.ends_with("/limit_bug.png"));
        assert!(presets[1]
            .activity
            .small_image
            .ends_with("/badge_quota.png"));

        let swarm = presets
            .iter()
            .find(|p| p.id == "antigravity_swarm")
            .expect("antigravity_swarm");
        assert!(swarm.favorite);
        assert_eq!(swarm.activity.party_size, 5);
        assert_eq!(swarm.activity.party_max, 5);

        let mut seen_ids = HashSet::new();
        for p in &presets {
            assert!(p.builtin);
            assert!(seen_ids.insert(p.id.as_str()), "duplicate id {}", p.id);
            assert!(
                matches!(p.category.as_str(), "ai" | "dev" | "vibe"),
                "unexpected category {}",
                p.category
            );
            assert!(
                validate_client_id(&p.activity.client_id).is_ok(),
                "invalid client_id on {}",
                p.id
            );
            assert!(
                (2..=128).contains(&p.activity.details.encode_utf16().count()),
                "details UTF-16 out of bounds on {}",
                p.id
            );
            assert!(
                (2..=128).contains(&p.activity.state.encode_utf16().count()),
                "state UTF-16 out of bounds on {}",
                p.id
            );
            assert!(p.activity.large_image.starts_with(PRESET_BASE_URL));
            assert!(p.activity.small_image.starts_with(PRESET_BASE_URL));
        }

        let ai_count = presets.iter().filter(|p| p.category == "ai").count();
        let dev_count = presets.iter().filter(|p| p.category == "dev").count();
        let vibe_count = presets.iter().filter(|p| p.category == "vibe").count();
        assert_eq!((ai_count, dev_count, vibe_count), (7, 9, 6));
    }
}
