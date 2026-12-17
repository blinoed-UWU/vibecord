export const PRESET_BASE_URL =
  "https://raw.githubusercontent.com/blinoed-UWU/vibecord/main/assets/presets";

export interface KnownDiscordApp {
  id: string;
  name: string;
  hint: string;
}

export const KNOWN_DISCORD_APPS: KnownDiscordApp[] = [
  { id: "1102935778570547282", name: "ChatGPT", hint: "Идеально для вайбкодинга" },
  { id: "1412019269562269769", name: "Google AI Studio (Gemini)", hint: "Контекст 2M токенов" },
  { id: "1209550314987061258", name: "Gemini Web", hint: "Чат с Gemini" },
  { id: "1326893434073776181", name: "Claude Presence", hint: "Промпт-дебаггинг и рефакторинг" },
  { id: "383226320970055681", name: "Visual Studio Code", hint: "Разработка и архитектура" },
  { id: "607587875122446359", name: "GitHub", hint: "Деплой и пулл-реквесты" },
  { id: "610123745033584651", name: "Stack Overflow", hint: "Поиск ответов из 2011 года" },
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
  {
    id: "vibecode",
    title: "Вайбкожу (ChatGPT)",
    remoteUrl: `${PRESET_BASE_URL}/vibecode.png`,
    localPreview: "/presets/vibecode.png",
    kind: "large",
  },
  {
    id: "gemini",
    title: "Вайбкожу (Gemini)",
    remoteUrl: `${PRESET_BASE_URL}/gemini.png`,
    localPreview: "/presets/gemini.png",
    kind: "large",
  },
  {
    id: "claude",
    title: "Вайбкожу (Claude)",
    remoteUrl: `${PRESET_BASE_URL}/claude.png`,
    localPreview: "/presets/claude.png",
    kind: "large",
  },
  {
    id: "bugfix",
    title: "1 баг -> 14 новых",
    remoteUrl: `${PRESET_BASE_URL}/bugfix.png`,
    localPreview: "/presets/bugfix.png",
    kind: "large",
  },
  {
    id: "deploy",
    title: "Деплой в пятницу",
    remoteUrl: `${PRESET_BASE_URL}/deploy.png`,
    localPreview: "/presets/deploy.png",
    kind: "large",
  },
  {
    id: "architect",
    title: "Архитектор + чай",
    remoteUrl: `${PRESET_BASE_URL}/architect.png`,
    localPreview: "/presets/architect.png",
    kind: "large",
  },
  {
    id: "chill",
    title: "AFK / Поток",
    remoteUrl: `${PRESET_BASE_URL}/chill.png`,
    localPreview: "/presets/chill.png",
    kind: "large",
  },
  {
    id: "vim",
    title: "Выход из Vim (:q!)",
    remoteUrl: `${PRESET_BASE_URL}/vim.png`,
    localPreview: "/presets/vim.png",
    kind: "large",
  },
  {
    id: "badge_fire",
    title: "Огонь (значок)",
    remoteUrl: `${PRESET_BASE_URL}/badge_fire.png`,
    localPreview: "/presets/badge_fire.png",
    kind: "badge",
  },
  {
    id: "badge_skull",
    title: "Череп (значок)",
    remoteUrl: `${PRESET_BASE_URL}/badge_skull.png`,
    localPreview: "/presets/badge_skull.png",
    kind: "badge",
  },
  {
    id: "badge_coffee",
    title: "Кофе (значок)",
    remoteUrl: `${PRESET_BASE_URL}/badge_coffee.png`,
    localPreview: "/presets/badge_coffee.png",
    kind: "badge",
  },
];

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
    hint: "В списке участников покажет ваш заголовок, например «Вайбкожу»",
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

/** Maps our GitHub raw preset URL to instant local bundled preview so preview never flickers offline. */
export function resolvePreviewImageSrc(url: string): string {
  const trimmed = url.trim();
  if (!trimmed) return "";
  const match = BUILTIN_GALLERY.find((g) => g.remoteUrl === trimmed);
  return match ? match.localPreview : trimmed;
}

export function resolveAppName(clientId: string, customName?: string | null): string {
  if (customName && customName.trim()) return customName.trim();
  const known = KNOWN_DISCORD_APPS.find((app) => app.id === clientId.trim());
  return known ? known.name : "Custom App";
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} Б`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} КБ`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} МБ`;
}
