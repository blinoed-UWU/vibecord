import { useState } from "react";
import { open as openFileDialog } from "@tauri-apps/plugin-dialog";
import { invoke } from "@tauri-apps/api/core";
import {
  Check,
  Clock,
  Image as ImageIcon,
  Link2,
  Loader2,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import {
  ACTIVITY_TYPES,
  BUILTIN_GALLERY,
  KNOWN_DISCORD_APPS,
  STATUS_DISPLAY_TYPES,
} from "../constants";
import type {
  ActivityButton,
  ActivityConfig,
  DiscordAppLookup,
  TimestampMode,
} from "../types";

interface ActivityEditorProps {
  activity: ActivityConfig;
  onChange: (next: ActivityConfig) => void;
  onAppNameResolved: (name: string | null) => void;
  onNotify: (message: string, tone?: "ok" | "error") => void;
}

type ExtraTab = "behavior" | "buttons" | "app";

export function ActivityEditor({
  activity,
  onChange,
  onAppNameResolved,
  onNotify,
}: ActivityEditorProps) {
  const [activeTab, setActiveTab] = useState<ExtraTab>("behavior");
  const [galleryTarget, setGalleryTarget] = useState<"large" | "small" | null>(
    null,
  );
  const [uploadingSlot, setUploadingSlot] = useState<"large" | "small" | null>(
    null,
  );
  const [lookingUpApp, setLookingUpApp] = useState(false);
  const [lookedUpApp, setLookedUpApp] = useState<DiscordAppLookup | null>(null);

  const update = (patch: Partial<ActivityConfig>) => {
    onChange({ ...activity, ...patch });
  };

  const handlePickLocalImage = async (slot: "large" | "small") => {
    try {
      const selected = await openFileDialog({
        multiple: false,
        title:
          slot === "large"
            ? "Выберите картинку для статуса"
            : "Выберите мини-значок",
        filters: [
          {
            name: "Изображения (PNG, JPG, GIF, WebP)",
            extensions: ["png", "jpg", "jpeg", "gif", "webp"],
          },
        ],
      });
      if (!selected || Array.isArray(selected)) return;

      setUploadingSlot(slot);
      const url = await invoke<string>("upload_local_image", {
        filePath: selected,
      });
      if (slot === "large") {
        update({ large_image: url });
      } else {
        update({ small_image: url });
      }
      onNotify("Картинка загружена и готова для Discord", "ok");
    } catch (err) {
      onNotify(
        `Не удалось загрузить картинку: ${err instanceof Error ? err.message : String(err)}`,
        "error",
      );
    } finally {
      setUploadingSlot(null);
    }
  };

  const handleLookupApp = async () => {
    setLookingUpApp(true);
    try {
      const info = await invoke<DiscordAppLookup>("lookup_discord_app", {
        clientId: activity.client_id,
      });
      setLookedUpApp(info);
      onAppNameResolved(info.name);
      onNotify(`Найдено приложение Discord: ${info.name}`, "ok");
    } catch (err) {
      setLookedUpApp(null);
      onNotify(
        err instanceof Error ? err.message : String(err),
        "error",
      );
    } finally {
      setLookingUpApp(false);
    }
  };

  const updateButton = (index: number, patch: Partial<ActivityButton>) => {
    const next = activity.buttons.map((b, i) =>
      i === index ? { ...b, ...patch } : b,
    );
    update({ buttons: next });
  };

  const addButton = () => {
    if (activity.buttons.length >= 2) return;
    update({
      buttons: [...activity.buttons, { label: "", url: "https://" }],
    });
  };

  const removeButton = (index: number) => {
    update({
      buttons: activity.buttons.filter((_, i) => i !== index),
    });
  };

  return (
    <section
      aria-label="Редактор статуса Discord"
      className="space-y-4 rounded-xl border border-[#252A34] bg-[#181B22] p-4"
    >
      {/* Text fields */}
      <div className="space-y-3">
        <div>
          <div className="mb-1 flex items-center justify-between">
            <label
              htmlFor="field-details"
              className="text-xs font-medium text-[#D8DEE9]"
            >
              Заголовок статуса (Details)
            </label>
            <span className="font-mono-num text-[11px] text-[#8C95A6]">
              {activity.details.length}/128
            </span>
          </div>
          <input
            id="field-details"
            type="text"
            maxLength={128}
            value={activity.details}
            onChange={(e) => update({ details: e.target.value })}
            placeholder="Например: Вайбкожу"
            className="w-full rounded-lg border border-[#2B3140] bg-[#111318] px-3 py-2 text-sm text-[#F2F4F8] placeholder-[#656E80] transition-colors focus:border-[#5865F2] focus:outline-none"
          />
        </div>

        <div>
          <div className="mb-1 flex items-center justify-between">
            <label
              htmlFor="field-state"
              className="text-xs font-medium text-[#D8DEE9]"
            >
              Описание (State)
            </label>
            <span className="font-mono-num text-[11px] text-[#8C95A6]">
              {activity.state.length}/128
            </span>
          </div>
          <textarea
            id="field-state"
            rows={2}
            maxLength={128}
            value={activity.state}
            onChange={(e) => update({ state: e.target.value })}
            placeholder='Например: Занимаюсь максимально тяжелой деятельностью по написанию "сделай красиво" в чат гпт'
            className="w-full resize-none rounded-lg border border-[#2B3140] bg-[#111318] px-3 py-2 text-sm text-[#F2F4F8] placeholder-[#656E80] transition-colors focus:border-[#5865F2] focus:outline-none"
          />
        </div>
      </div>

      {/* Images section */}
      <div className="space-y-3 border-t border-[#232833] pt-3.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ImageIcon className="h-4 w-4 text-[#8EA1FF]" aria-hidden="true" />
            <h3 className="text-xs font-semibold text-[#F2F4F8]">
              Картинка и мини-значок
            </h3>
          </div>
          <span className="text-[11px] text-[#8C95A6]">
            PNG, JPG, WebP и GIF (прямой URL или с ПК)
          </span>
        </div>

        {/* Large Image */}
        <div className="space-y-2">
          <label
            htmlFor="field-large-img"
            className="block text-xs font-medium text-[#C9D0DF]"
          >
            Основная картинка
          </label>
          <div className="flex flex-wrap gap-2">
            <input
              id="field-large-img"
              type="url"
              value={activity.large_image}
              onChange={(e) => update({ large_image: e.target.value })}
              placeholder="https://... (ссылка на картинку или GIF)"
              className="min-w-[200px] flex-1 rounded-lg border border-[#2B3140] bg-[#111318] px-3 py-2 text-xs text-[#F2F4F8] placeholder-[#656E80] focus:border-[#5865F2] focus:outline-none"
            />
            <button
              type="button"
              disabled={uploadingSlot !== null}
              onClick={() => void handlePickLocalImage("large")}
              className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-[#2F3748] bg-[#1E222B] px-3 py-1.5 text-xs font-medium text-[#E2E6F0] transition-colors hover:border-[#4A5570] hover:bg-[#252B37] cursor-pointer disabled:opacity-50"
            >
              {uploadingSlot === "large" ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>Загрузить с ПК</span>
            </button>
            <button
              type="button"
              onClick={() =>
                setGalleryTarget(galleryTarget === "large" ? null : "large")
              }
              className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                galleryTarget === "large"
                  ? "border-[#5865F2] bg-[#5865F2]/20 text-white"
                  : "border-[#2F3748] bg-[#1E222B] text-[#E2E6F0] hover:border-[#4A5570]"
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Галерея</span>
            </button>
          </div>

          <input
            type="text"
            maxLength={128}
            aria-label="Подсказка при наведении на основную картинку"
            value={activity.large_text}
            onChange={(e) => update({ large_text: e.target.value })}
            placeholder="Подпись при наведении на картинку (необязательно)"
            className="w-full rounded-lg border border-[#252A34] bg-[#111318] px-3 py-1.5 text-xs text-[#D8DEE9] placeholder-[#656E80] focus:border-[#5865F2] focus:outline-none"
          />
        </div>

        {/* Small Badge */}
        <div className="space-y-2">
          <label
            htmlFor="field-small-img"
            className="block text-xs font-medium text-[#C9D0DF]"
          >
            Мини-значок в углу (необязательно)
          </label>
          <div className="flex flex-wrap gap-2">
            <input
              id="field-small-img"
              type="url"
              value={activity.small_image}
              onChange={(e) => update({ small_image: e.target.value })}
              placeholder="Оставьте пустым или укажите URL мини-иконки"
              className="min-w-[200px] flex-1 rounded-lg border border-[#2B3140] bg-[#111318] px-3 py-2 text-xs text-[#F2F4F8] placeholder-[#656E80] focus:border-[#5865F2] focus:outline-none"
            />
            <button
              type="button"
              disabled={uploadingSlot !== null}
              onClick={() => void handlePickLocalImage("small")}
              className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-[#2F3748] bg-[#1E222B] px-3 py-1.5 text-xs font-medium text-[#E2E6F0] transition-colors hover:border-[#4A5570] hover:bg-[#252B37] cursor-pointer disabled:opacity-50"
            >
              {uploadingSlot === "small" ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>С ПК</span>
            </button>
            <button
              type="button"
              onClick={() =>
                setGalleryTarget(galleryTarget === "small" ? null : "small")
              }
              className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                galleryTarget === "small"
                  ? "border-[#5865F2] bg-[#5865F2]/20 text-white"
                  : "border-[#2F3748] bg-[#1E222B] text-[#E2E6F0] hover:border-[#4A5570]"
              }`}
            >
              <span>Значки</span>
            </button>
          </div>

          {activity.small_image.trim() && (
            <input
              type="text"
              maxLength={128}
              aria-label="Подсказка при наведении на мини-значок"
              value={activity.small_text}
              onChange={(e) => update({ small_text: e.target.value })}
              placeholder="Подпись при наведении на мини-значок"
              className="w-full rounded-lg border border-[#252A34] bg-[#111318] px-3 py-1.5 text-xs text-[#D8DEE9] placeholder-[#656E80] focus:border-[#5865F2] focus:outline-none"
            />
          )}
        </div>

        {/* Inline Built-in Artwork Gallery */}
        {galleryTarget && (
          <div className="rounded-lg border border-[#323948] bg-[#111318] p-3">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-medium text-[#E2E6F0]">
                {galleryTarget === "large"
                  ? "Выберите основную картинку"
                  : "Выберите мини-значок"}
              </span>
              <button
                type="button"
                onClick={() => setGalleryTarget(null)}
                className="text-xs text-[#9AA2B2] hover:text-white cursor-pointer"
              >
                Закрыть
              </button>
            </div>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
              {BUILTIN_GALLERY.map((item) => {
                const current =
                  galleryTarget === "large"
                    ? activity.large_image
                    : activity.small_image;
                const active = current === item.remoteUrl;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      if (galleryTarget === "large") {
                        update({ large_image: item.remoteUrl });
                      } else {
                        update({ small_image: item.remoteUrl });
                      }
                      setGalleryTarget(null);
                    }}
                    className={`flex flex-col items-center gap-1.5 rounded-lg border p-2 text-center transition-colors cursor-pointer ${
                      active
                        ? "border-[#5865F2] bg-[#5865F2]/20"
                        : "border-[#252A34] bg-[#181B22] hover:border-[#3E475C]"
                    }`}
                  >
                    <img
                      src={item.localPreview}
                      alt={item.title}
                      className="h-12 w-12 rounded-md object-cover"
                    />
                    <span className="line-clamp-1 text-[11px] text-[#CFD6E4]">
                      {item.title}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Tabbed Extra Options */}
      <div className="border-t border-[#232833] pt-3.5">
        <div
          role="tablist"
          aria-label="Дополнительные настройки статуса"
          className="mb-3 flex flex-wrap gap-1.5"
        >
          {(
            [
              { id: "behavior", label: "Тип и таймер", icon: Clock },
              {
                id: "buttons",
                label: `Кнопки (${activity.buttons.length}/2)`,
                icon: Link2,
              },
              { id: "app", label: "Приложение (App ID)", icon: Search },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const selected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex min-h-[32px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  selected
                    ? "border-[#5865F2] bg-[#5865F2]/20 text-white"
                    : "border-[#252A34] bg-[#13161D] text-[#9AA2B2] hover:border-[#394154] hover:text-[#E2E6F0]"
                }`}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Tab 1: Type, Display Mode & Timer */}
        {activeTab === "behavior" && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="select-activity-type"
                className="mb-1 block text-xs font-medium text-[#C9D0DF]"
              >
                Тип активности
              </label>
              <select
                id="select-activity-type"
                value={activity.activity_type}
                onChange={(e) =>
                  update({ activity_type: Number(e.target.value) })
                }
                className="w-full rounded-lg border border-[#2B3140] bg-[#111318] px-3 py-2 text-xs text-[#F2F4F8] focus:border-[#5865F2] focus:outline-none"
              >
                {ACTIVITY_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="select-status-display"
                className="mb-1 block text-xs font-medium text-[#C9D0DF]"
              >
                Что показывать в списке участников
              </label>
              <select
                id="select-status-display"
                value={activity.status_display_type}
                onChange={(e) =>
                  update({ status_display_type: Number(e.target.value) })
                }
                className="w-full rounded-lg border border-[#2B3140] bg-[#111318] px-3 py-2 text-xs text-[#F2F4F8] focus:border-[#5865F2] focus:outline-none"
              >
                {STATUS_DISPLAY_TYPES.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="select-timer-mode"
                className="mb-1 block text-xs font-medium text-[#C9D0DF]"
              >
                Таймер статуса
              </label>
              <select
                id="select-timer-mode"
                value={activity.timestamp_mode}
                onChange={(e) =>
                  update({ timestamp_mode: e.target.value as TimestampMode })
                }
                className="w-full rounded-lg border border-[#2B3140] bg-[#111318] px-3 py-2 text-xs text-[#F2F4F8] focus:border-[#5865F2] focus:outline-none"
              >
                <option value="elapsed">Считать с момента запуска</option>
                <option value="custom_backdate">
                  Уже N часов подряд (назад)
                </option>
                <option value="countdown">Обратный отсчет</option>
                <option value="none">Без таймера</option>
              </select>
            </div>

            {activity.timestamp_mode === "custom_backdate" && (
              <div>
                <label
                  htmlFor="input-backdate-hours"
                  className="mb-1 block text-xs font-medium text-[#C9D0DF]"
                >
                  Сколько часов уже идет
                </label>
                <input
                  id="input-backdate-hours"
                  type="number"
                  min={1}
                  max={999}
                  value={activity.backdate_hours}
                  onChange={(e) =>
                    update({
                      backdate_hours: Math.max(1, Number(e.target.value) || 1),
                    })
                  }
                  className="font-mono-num w-full rounded-lg border border-[#2B3140] bg-[#111318] px-3 py-2 text-xs text-[#F2F4F8] focus:border-[#5865F2] focus:outline-none"
                />
              </div>
            )}

            {activity.timestamp_mode === "countdown" && (
              <div>
                <label
                  htmlFor="input-countdown-min"
                  className="mb-1 block text-xs font-medium text-[#C9D0DF]"
                >
                  Длительность (минут)
                </label>
                <input
                  id="input-countdown-min"
                  type="number"
                  min={1}
                  max={10080}
                  value={activity.countdown_minutes}
                  onChange={(e) =>
                    update({
                      countdown_minutes: Math.max(
                        1,
                        Number(e.target.value) || 1,
                      ),
                    })
                  }
                  className="font-mono-num w-full rounded-lg border border-[#2B3140] bg-[#111318] px-3 py-2 text-xs text-[#F2F4F8] focus:border-[#5865F2] focus:outline-none"
                />
              </div>
            )}
          </div>
        )}

        {/* Tab 2: Buttons */}
        {activeTab === "buttons" && (
          <div className="space-y-2.5">
            {activity.buttons.map((btn, idx) => (
              <div
                key={idx}
                className="flex flex-wrap items-center gap-2 rounded-lg border border-[#252A34] bg-[#111318] p-2.5"
              >
                <input
                  type="text"
                  maxLength={32}
                  aria-label={`Текст кнопки ${idx + 1}`}
                  value={btn.label}
                  onChange={(e) => updateButton(idx, { label: e.target.value })}
                  placeholder="Текст кнопки (до 32 симв.)"
                  className="min-w-[140px] flex-1 rounded-md border border-[#2B3140] bg-[#181B22] px-2.5 py-1.5 text-xs text-[#F2F4F8] placeholder-[#656E80] focus:border-[#5865F2] focus:outline-none"
                />
                <input
                  type="url"
                  aria-label={`Ссылка кнопки ${idx + 1}`}
                  value={btn.url}
                  onChange={(e) => updateButton(idx, { url: e.target.value })}
                  placeholder="https://example.com"
                  className="min-w-[180px] flex-[1.4] rounded-md border border-[#2B3140] bg-[#181B22] px-2.5 py-1.5 text-xs text-[#F2F4F8] placeholder-[#656E80] focus:border-[#5865F2] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => removeButton(idx)}
                  aria-label={`Удалить кнопку ${idx + 1}`}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[#3E272B] bg-[#24181B] text-[#F39DA0] hover:border-[#ED4245] hover:text-white cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            ))}

            {activity.buttons.length < 2 && (
              <button
                type="button"
                onClick={addButton}
                className="inline-flex min-h-[32px] items-center gap-1.5 rounded-lg border border-dashed border-[#343C4F] bg-[#13161D] px-3 py-1.5 text-xs font-medium text-[#C9D0DF] hover:border-[#5865F2] hover:text-white cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Добавить кнопку ({activity.buttons.length}/2)</span>
              </button>
            )}

            <p className="text-[11px] text-[#8C95A6]">
              Примечание: в самом клиенте Discord кнопки на собственной карточке кликабельны только для других пользователей.
            </p>
          </div>
        )}

        {/* Tab 3: Discord App ID */}
        {activeTab === "app" && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
              {KNOWN_DISCORD_APPS.map((app) => {
                const selected = activity.client_id.trim() === app.id;
                return (
                  <button
                    key={app.id}
                    type="button"
                    onClick={() => {
                      update({ client_id: app.id });
                      setLookedUpApp(null);
                      onAppNameResolved(app.name);
                    }}
                    className={`flex items-center justify-between gap-2 rounded-lg border px-2.5 py-2 text-left text-xs transition-colors cursor-pointer ${
                      selected
                        ? "border-[#5865F2] bg-[#5865F2]/20 text-white"
                        : "border-[#252A34] bg-[#111318] text-[#C9D0DF] hover:border-[#394154]"
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="truncate font-medium">{app.name}</div>
                      <div className="truncate text-[10px] text-[#8C95A6]">
                        {app.hint}
                      </div>
                    </div>
                    {selected && (
                      <Check
                        className="h-3.5 w-3.5 shrink-0 text-[#8EA1FF]"
                        aria-hidden="true"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            <div>
              <label
                htmlFor="field-client-id"
                className="mb-1 block text-xs font-medium text-[#C9D0DF]"
              >
                Или укажите свой Discord Application ID (17–20 цифр)
              </label>
              <div className="flex gap-2">
                <input
                  id="field-client-id"
                  type="text"
                  value={activity.client_id}
                  onChange={(e) => {
                    update({ client_id: e.target.value.replace(/\s+/g, "") });
                    onAppNameResolved(null);
                  }}
                  placeholder="1102935778570547282"
                  className="font-mono-num flex-1 rounded-lg border border-[#2B3140] bg-[#111318] px-3 py-2 text-xs text-[#F2F4F8] focus:border-[#5865F2] focus:outline-none"
                />
                <button
                  type="button"
                  disabled={lookingUpApp}
                  onClick={() => void handleLookupApp()}
                  className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-[#2F3748] bg-[#1E222B] px-3 py-1.5 text-xs font-medium text-[#E2E6F0] hover:border-[#4A5570] cursor-pointer disabled:opacity-50"
                >
                  {lookingUpApp ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <Search className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span>Проверить ID</span>
                </button>
              </div>
              {lookedUpApp && (
                <p className="mt-1.5 text-xs text-[#A7F3C5]">
                  Подтверждено в Discord: <strong>{lookedUpApp.name}</strong>
                </p>
              )}
              <p className="mt-1.5 text-[11px] text-[#8C95A6]">
                Встроенные ID работают сразу без настройки. Свой ID нужен только если вы хотите задать уникальное название игры в шапке карточки (создается за 30 секунд в Discord Developer Portal).
              </p>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
