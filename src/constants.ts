import type { AccentTheme } from "./types";

export const PRESET_BASE_URL =
  "https://raw.githubusercontent.com/blinoed-UWU/vibecord/main/assets/presets";

export const OFFICIAL_WEBSITE_URL = "https://blinoed-uwu.github.io/vibecord/";
export const GITHUB_REPO_URL = "https://github.com/blinoed-UWU/vibecord";

export interface KnownDiscordApp {
  id: string;
  name: string;
  hint: string;
}

export const KNOWN_DISCORD_APPS: KnownDiscordApp[] = [
  { id: "1102935778570547282", name: "ChatGPT", hint: "Идеально для вайбкодинга" },
  { id: "1412019269562269769", name: "Google AI Studio (Gemini)", hint: "Контекст 2M токенов и рой агентов" },
  { id: "1209550314987061258", name: "Gemini Web", hint: "Чат с Gemini" },
  { id: "1326893434073776181", name: "Claude Presence", hint: "Промпт-дебаггинг и рефакторинг" },
  { id: "383226320970055681", name: "Visual Studio Code", hint: "Разработка и архитектура" },
  { id: "607587875122446359", name: "GitHub", hint: "Деплой, git blame, Rust и конфиги" },
  { id: "610123745033584651", name: "Stack Overflow", hint: "Копипаста и треды 2011 года" },
  { id: "792735245488488458", name: "PreMiD", hint: "Универсальный кастомный статус" },
];

export interface GalleryItem {
  id: string;
  title: string;
  remoteUrl: string;
  localPreview: string;
  kind: "large" | "badge";
}

export const BUILTIN_GALLERY: GalleryItem[] = [
  // 22 built-in large covers
  {
    id: "limit_bug",
    title: "Жук-лимитоед",
    remoteUrl: `${PRESET_BASE_URL}/limit_bug.png`,
    localPreview: "/presets/limit_bug.png",
    kind: "large",
  },
  {
    id: "vibecode",
    title: "ChatGPT вайб",
    remoteUrl: `${PRESET_BASE_URL}/vibecode.png`,
    localPreview: "/presets/vibecode.png",
    kind: "large",
  },
  {
    id: "swarm_agents",
    title: "Рой агентов",
    remoteUrl: `${PRESET_BASE_URL}/swarm_agents.png`,
    localPreview: "/presets/swarm_agents.png",
    kind: "large",
  },
  {
    id: "gemini",
    title: "Gemini 2M",
    remoteUrl: `${PRESET_BASE_URL}/gemini.png`,
    localPreview: "/presets/gemini.png",
    kind: "large",
  },
  {
    id: "claude",
    title: "Claude промпт",
    remoteUrl: `${PRESET_BASE_URL}/claude.png`,
    localPreview: "/presets/claude.png",
    kind: "large",
  },
  {
    id: "tokens_burn",
    title: "Сжигаю токены",
    remoteUrl: `${PRESET_BASE_URL}/tokens_burn.png`,
    localPreview: "/presets/tokens_burn.png",
    kind: "large",
  },
  {
    id: "cursor_tab",
    title: "Tab в прод",
    remoteUrl: `${PRESET_BASE_URL}/cursor_tab.png`,
    localPreview: "/presets/cursor_tab.png",
    kind: "large",
  },
  {
    id: "bugfix",
    title: "1 баг, 14 новых",
    remoteUrl: `${PRESET_BASE_URL}/bugfix.png`,
    localPreview: "/presets/bugfix.png",
    kind: "large",
  },
  {
    id: "deploy",
    title: "Деплой 23:59",
    remoteUrl: `${PRESET_BASE_URL}/deploy.png`,
    localPreview: "/presets/deploy.png",
    kind: "large",
  },
  {
    id: "duct_tape",
    title: "Костыль 2019",
    remoteUrl: `${PRESET_BASE_URL}/duct_tape.png`,
    localPreview: "/presets/duct_tape.png",
    kind: "large",
  },
  {
    id: "git_blame",
    title: "git blame — я",
    remoteUrl: `${PRESET_BASE_URL}/git_blame.png`,
    localPreview: "/presets/git_blame.png",
    kind: "large",
  },
  {
    id: "copypaste",
    title: "Копипастер",
    remoteUrl: `${PRESET_BASE_URL}/copypaste.png`,
    localPreview: "/presets/copypaste.png",
    kind: "large",
  },
  {
    id: "architect",
    title: "Архитектор",
    remoteUrl: `${PRESET_BASE_URL}/architect.png`,
    localPreview: "/presets/architect.png",
    kind: "large",
  },
  {
    id: "rust_build",
    title: "Cargo build",
    remoteUrl: `${PRESET_BASE_URL}/rust_build.png`,
    localPreview: "/presets/rust_build.png",
    kind: "large",
  },
  {
    id: "meeting",
    title: "Созвон без мика",
    remoteUrl: `${PRESET_BASE_URL}/meeting.png`,
    localPreview: "/presets/meeting.png",
    kind: "large",
  },
  {
    id: "vim",
    title: "Выход из Vim",
    remoteUrl: `${PRESET_BASE_URL}/vim.png`,
    localPreview: "/presets/vim.png",
    kind: "large",
  },
  {
    id: "shower_debug",
    title: "Дебаг в душе",
    remoteUrl: `${PRESET_BASE_URL}/shower_debug.png`,
    localPreview: "/presets/shower_debug.png",
    kind: "large",
  },
  {
    id: "tea_afk",
    title: "Ушел за чаем",
    remoteUrl: `${PRESET_BASE_URL}/tea_afk.png`,
    localPreview: "/presets/tea_afk.png",
    kind: "large",
  },
  {
    id: "chill",
    title: "Глубокий поток",
    remoteUrl: `${PRESET_BASE_URL}/chill.png`,
    localPreview: "/presets/chill.png",
    kind: "large",
  },
  {
    id: "lofi",
    title: "Ночной Lo-Fi",
    remoteUrl: `${PRESET_BASE_URL}/lofi.png`,
    localPreview: "/presets/lofi.png",
    kind: "large",
  },
  {
    id: "linux_rice",
    title: "Linux райс",
    remoteUrl: `${PRESET_BASE_URL}/linux_rice.png`,
    localPreview: "/presets/linux_rice.png",
    kind: "large",
  },
  {
    id: "gaming",
    title: "1 катка до сна",
    remoteUrl: `${PRESET_BASE_URL}/gaming.png`,
    localPreview: "/presets/gaming.png",
    kind: "large",
  },

  // 7 built-in corner badges
  {
    id: "badge_quota",
    title: "Квота 3%",
    remoteUrl: `${PRESET_BASE_URL}/badge_quota.png`,
    localPreview: "/presets/badge_quota.png",
    kind: "badge",
  },
  {
    id: "badge_fire",
    title: "Огонь",
    remoteUrl: `${PRESET_BASE_URL}/badge_fire.png`,
    localPreview: "/presets/badge_fire.png",
    kind: "badge",
  },
  {
    id: "badge_ai",
    title: "ИИ-искра",
    remoteUrl: `${PRESET_BASE_URL}/badge_ai.png`,
    localPreview: "/presets/badge_ai.png",
    kind: "badge",
  },
  {
    id: "badge_coffee",
    title: "Кофе",
    remoteUrl: `${PRESET_BASE_URL}/badge_coffee.png`,
    localPreview: "/presets/badge_coffee.png",
    kind: "badge",
  },
  {
    id: "badge_skull",
    title: "Череп",
    remoteUrl: `${PRESET_BASE_URL}/badge_skull.png`,
    localPreview: "/presets/badge_skull.png",
    kind: "badge",
  },
  {
    id: "badge_moon",
    title: "Луна",
    remoteUrl: `${PRESET_BASE_URL}/badge_moon.png`,
    localPreview: "/presets/badge_moon.png",
    kind: "badge",
  },
  {
    id: "badge_linux",
    title: "Терминал",
    remoteUrl: `${PRESET_BASE_URL}/badge_linux.png`,
    localPreview: "/presets/badge_linux.png",
    kind: "badge",
  },
];

// O(1) lookup maps for hot render paths (react-performance §7)
const PREVIEW_SRC_BY_REMOTE = new Map<string, string>(
  BUILTIN_GALLERY.map((item) => [item.remoteUrl, item.localPreview]),
);

const KNOWN_APP_NAME_BY_ID = new Map<string, string>(
  KNOWN_DISCORD_APPS.map((app) => [app.id, app.name]),
);

export const ACTIVITY_TYPES = [
  { value: 0, label: "Играет", prefix: "Играет в" },
  { value: 2, label: "Слушает", prefix: "Слушает" },
  { value: 3, label: "Смотрит", prefix: "Смотрит" },
  { value: 5, label: "Соревнуется", prefix: "Соревнуется в" },
] as const;

export const STATUS_DISPLAY_TYPES = [
  {
    value: 2,
    label: "Верхнюю строку (Details)",
    hint: "В списке участников покажет ваш заголовок, например «Молю жука-лимитоеда...»",
  },
  {
    value: 1,
    label: "Описание (State)",
    hint: "В списке участников покажет текст описания",
  },
  {
    value: 0,
    label: "Название приложения",
    hint: "Классический режим: покажет название App ID (например ChatGPT)",
  },
] as const;

export interface AccentThemeOption {
  id: AccentTheme;
  label: string;
  swatch: string;
  description: string;
}

export const ACCENT_THEMES: AccentThemeOption[] = [
  {
    id: "blurple",
    label: "Blurple",
    swatch: "#5865F2",
    description: "Классический акцент Discord",
  },
  {
    id: "indigo",
    label: "Индиго",
    swatch: "#6366F1",
    description: "Холодный студийный фиолетовый",
  },
  {
    id: "emerald",
    label: "Изумруд",
    swatch: "#23A55A",
    description: "Спокойный онлайн-зеленый",
  },
  {
    id: "ember",
    label: "Янтарь",
    swatch: "#E07A5F",
    description: "Теплый ночной ламповый тон",
  },
];

export const PRESET_CATEGORY_FILTERS = [
  { id: "all", label: "Все" },
  { id: "favorites", label: "Избранное" },
  { id: "ai", label: "ИИ" },
  { id: "dev", label: "Разработка" },
  { id: "vibe", label: "Чилл" },
  { id: "custom", label: "Свои" },
] as const;

export type PresetFilterId = (typeof PRESET_CATEGORY_FILTERS)[number]["id"];

export const BACKDATE_QUICK_HOURS = [1, 4, 8, 12, 24] as const;

export const ROTATION_INTERVAL_CHIPS = [1, 5, 15, 30, 60] as const;

export function normalizeAccentTheme(value: string | undefined): AccentTheme {
  if (
    value === "blurple" ||
    value === "indigo" ||
    value === "emerald" ||
    value === "ember"
  ) {
    return value;
  }
  return "blurple";
}

/** Maps our GitHub raw preset URL to instant local bundled preview in O(1) so preview never flickers offline. */
export function resolvePreviewImageSrc(url: string): string {
  const trimmed = url.trim();
  if (!trimmed) return "";
  return PREVIEW_SRC_BY_REMOTE.get(trimmed) ?? trimmed;
}

export function resolveAppName(
  clientId: string,
  customName?: string | null,
): string {
  if (customName && customName.trim()) return customName.trim();
  return KNOWN_APP_NAME_BY_ID.get(clientId.trim()) ?? "Custom App";
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} Б`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} КБ`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} МБ`;
}

export function formatLogTime(timestampUnix: number): string {
  const date = new Date(timestampUnix * 1000);
  return date.toLocaleTimeString("ru-RU", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

/** Returns a gentle warning string if a pasted image URL looks like a webpage rather than a direct image file. */
export function getImageUrlWarning(url: string): string | null {
  const trimmed = url.trim();
  if (!trimmed) return null;

  if (!/^https?:\/\//i.test(trimmed)) {
    return "Discord принимает внешние картинки только по ссылке с https:// (или используйте загрузку с ПК).";
  }

  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.toLowerCase();
    const path = parsed.pathname.toLowerCase();

    if (host === "catbox.moe" && path.startsWith("/c/")) {
      return "Похоже на страницу просмотра catbox.moe/c/... — Discord нужна прямая ссылка вида files.catbox.moe/...";
    }
    if (
      (host === "imgur.com" || host === "www.imgur.com") &&
      (path.startsWith("/a/") || path.startsWith("/gallery/"))
    ) {
      return "Ссылка ведет на альбом Imgur. Используйте прямую ссылку вида i.imgur.com/имя.png.";
    }
    if (host === "github.com" && path.includes("/blob/")) {
      return "Это HTML-страница GitHub. Для Discord замените адрес на raw.githubusercontent.com.";
    }
  } catch {
    return "Проверьте формат ссылки: адрес выглядит некорректно.";
  }

  return null;
}

export function formatCategoryLabel(category: string): string {
  switch (category) {
    case "ai":
      return "ИИ";
    case "dev":
      return "Разработка";
    case "vibe":
      return "Чилл";
    case "custom":
      return "Свой";
    default:
      return category || "Свой";
  }
}

/** Traps keyboard Tab/Shift+Tab focus within an active modal container (WCAG 2.2 SC 2.1.2). */
export function trapDialogTabKey(
  event: { key: string; shiftKey: boolean; preventDefault: () => void },
  container: HTMLElement | null,
): void {
  if (event.key !== "Tab" || !container) return;
  const focusables = Array.from(
    container.querySelectorAll<HTMLElement>(
      'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
    ),
  );
  if (focusables.length === 0) return;
  const first = focusables[0];
  const last = focusables[focusables.length - 1];
  const active = document.activeElement as HTMLElement | null;

  if (event.shiftKey) {
    if (!active || active === first || !container.contains(active)) {
      event.preventDefault();
      last.focus();
    }
  } else if (!active || active === last || !container.contains(active)) {
    event.preventDefault();
    first.focus();
  }
}
