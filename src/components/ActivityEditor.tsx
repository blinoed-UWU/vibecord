import { memo, useDeferredValue, useEffect, useMemo, useState } from "react";
import { open as openFileDialog } from "@tauri-apps/plugin-dialog";
import { invoke } from "@tauri-apps/api/core";
import {
  AlertTriangle,
  BookOpen,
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
  Users,
  X,
} from "lucide-react";
import {
  ACTIVITY_TYPES,
  BACKDATE_QUICK_HOURS,
  BUILTIN_GALLERY,
  KNOWN_DISCORD_APPS,
  STATUS_DISPLAY_TYPES,
  getImageUrlWarning,
} from "../constants";
import { isTauriRuntime } from "../mockRuntime";
import {
  PHRASE_CATEGORY_FILTERS,
  type PhraseFilterId,
  STATUS_PHRASES,
  formatPhraseCategoryLabel,
  pickRandomPhrase,
} from "../phrases";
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
type GalleryFilter = "large" | "badge";

const LARGE_GALLERY_ITEMS = BUILTIN_GALLERY.filter((i) => i.kind === "large");
const BADGE_GALLERY_ITEMS = BUILTIN_GALLERY.filter((i) => i.kind === "badge");

export const ActivityEditor = memo(function ActivityEditor({
  activity,
  onChange,
  onAppNameResolved,
  onNotify,
}: ActivityEditorProps) {
  const [activeTab, setActiveTab] = useState<ExtraTab>("behavior");
  const [galleryTarget, setGalleryTarget] = useState<"large" | "small" | null>(
    null,
  );
  const [galleryFilter, setGalleryFilter] = useState<GalleryFilter>("large");
  const [uploadingSlot, setUploadingSlot] = useState<"large" | "small" | null>(
    null,
  );
  const [lookingUpApp, setLookingUpApp] = useState(false);
  const [lookedUpApp, setLookedUpApp] = useState<DiscordAppLookup | null>(null);

  // Phrase Bank drawer state
  const [phraseBankOpen, setPhraseBankOpen] = useState(false);
  const [phraseCategory, setPhraseCategory] = useState<PhraseFilterId>("all");
  const [phraseQuery, setPhraseQuery] = useState("");
  const deferredPhraseQuery = useDeferredValue(phraseQuery);

  // Close inline drawers on Escape (WCAG 2.2 SC 2.1.2)
  useEffect(() => {
    if (!phraseBankOpen && galleryTarget === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (phraseBankOpen) {
          setPhraseBankOpen(false);
        } else if (galleryTarget !== null) {
          setGalleryTarget(null);
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [phraseBankOpen, galleryTarget]);

  const update = (patch: Partial<ActivityConfig>) => {
    onChange({ ...activity, ...patch });
  };

  const handleRollRandomPhrase = () => {
    const picked = pickRandomPhrase(activity.details, activity.state);
    update({
      details: picked.details,
      state: picked.state,
    });
  };

  const filteredPhrases = useMemo(() => {
    const q = deferredPhraseQuery.trim().toLowerCase();
    return STATUS_PHRASES.filter((item) => {
      if (phraseCategory !== "all" && item.category !== phraseCategory) {
        return false;
      }
      if (!q) return true;
      return (
        item.details.toLowerCase().includes(q) ||
        item.state.toLowerCase().includes(q)
      );
    });
  }, [phraseCategory, deferredPhraseQuery]);

  const openGalleryFor = (slot: "large" | "small") => {
    if (galleryTarget === slot) {
      setGalleryTarget(null);
      return;
    }
    setGalleryTarget(slot);
    setGalleryFilter(slot === "large" ? "large" : "badge");
  };

  const handlePickLocalImage = async (slot: "large" | "small") => {
    if (!isTauriRuntime()) {
      onNotify(
        "Загрузка локальных файлов доступна в настольном приложении VibeCord",
        "error",
      );
      return;
    }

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
    const cleanId = activity.client_id.trim();
    if (!/^\d{17,20}$/.test(cleanId)) {
      onNotify("Discord Application ID должен содержать от 17 до 20 цифр", "error");
      return;
    }

    setLookingUpApp(true);
    try {
      if (!isTauriRuntime()) {
        const known = KNOWN_DISCORD_APPS.find((a) => a.id === cleanId);
        const mockInfo: DiscordAppLookup = {
          id: cleanId,
          name: known?.name ?? `App ${cleanId.slice(-4)}`,
          icon_url: null,
        };
        setLookedUpApp(mockInfo);
        onAppNameResolved(mockInfo.name);
        onNotify(`Найдено приложение Discord: ${mockInfo.name}`, "ok");
        return;
      }

      const info = await invoke<DiscordAppLookup>("lookup_discord_app", {
        clientId: cleanId,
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

  const handlePartySizeChange = (raw: string) => {
    const parsed = Math.max(0, Math.min(999, Math.floor(Number(raw) || 0)));
    if (parsed === 0) {
      update({ party_size: 0, party_max: 0 });
    } else if (activity.party_max === 0) {
      update({ party_size: parsed, party_max: Math.max(parsed, 5) });
    } else {
      update({ party_size: parsed });
    }
  };

  const handlePartyMaxChange = (raw: string) => {
    const parsed = Math.max(0, Math.min(999, Math.floor(Number(raw) || 0)));
    if (parsed === 0) {
      update({ party_size: 0, party_max: 0 });
    } else {
      update({
        party_max: parsed,
        party_size: activity.party_size === 0 ? 1 : activity.party_size,
      });
    }
  };

  const largeUrlWarning = getImageUrlWarning(activity.large_image);
  const smallUrlWarning = getImageUrlWarning(activity.small_image);
  const partyInvalid =
    activity.party_size > 0 && activity.party_max < activity.party_size;

  const galleryItems =
    galleryFilter === "large" ? LARGE_GALLERY_ITEMS : BADGE_GALLERY_ITEMS;

  return (
    <section
      aria-label="Редактор статуса Discord"
      className="space-y-4 rounded-xl border border-[var(--vc-border)] bg-[var(--vc-panel)] p-4"
    >
      {/* Header of Details/State card with 1-Click Randomizer & Phrase Bank */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-xs font-semibold text-[var(--vc-text)]">
              Текст статуса
            </h3>
            <p className="text-[11px] text-[var(--vc-text-muted)]">
              Напишите свой вариант или подставьте готовую фразу в один клик
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={handleRollRandomPhrase}
              title="Подставить случайную не повторяющуюся пару Заголовок + Описание"
              className="inline-flex min-h-[30px] items-center gap-1.5 rounded-lg border border-[var(--vc-border-strong)] bg-[var(--vc-panel-elevated)] px-2.5 py-1 text-xs font-medium text-[#E4E8F2] transition-colors hover:border-[var(--vc-accent-border)] hover:text-white cursor-pointer"
            >
              <span aria-hidden="true">🎲</span>
              <span>Случайная фраза</span>
            </button>

            <button
              type="button"
              aria-expanded={phraseBankOpen}
              aria-controls="phrase-bank-drawer"
              onClick={() => setPhraseBankOpen((prev) => !prev)}
              className={`inline-flex min-h-[30px] items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                phraseBankOpen
                  ? "vc-pill-active font-semibold"
                  : "border-[var(--vc-border-strong)] bg-[var(--vc-panel-elevated)] text-[#E4E8F2] hover:border-[var(--vc-accent-border)] hover:text-white"
              }`}
            >
              <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Копилка фраз ({STATUS_PHRASES.length})</span>
            </button>
          </div>
        </div>

        {/* Inline Searchable & Categorized Phrase Bank Drawer */}
        {phraseBankOpen && (
          <div
            id="phrase-bank-drawer"
            role="region"
            aria-label="Копилка готовых фраз для статуса"
            className="space-y-2.5 rounded-xl border border-[var(--vc-border-strong)] bg-[var(--vc-input)] p-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div
                role="group"
                aria-label="Категории фраз"
                className="flex flex-wrap items-center gap-1"
              >
                {PHRASE_CATEGORY_FILTERS.map((cat) => {
                  const active = phraseCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setPhraseCategory(cat.id)}
                      className={`min-h-[26px] rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                        active
                          ? "vc-pill-active"
                          : "border-transparent bg-[var(--vc-panel)] text-[var(--vc-text-muted)] hover:border-[var(--vc-border)] hover:text-white"
                      }`}
                    >
                      {cat.label}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => setPhraseBankOpen(false)}
                aria-label="Закрыть копилку фраз"
                className="inline-flex min-h-[26px] items-center gap-1 rounded-md px-2 text-xs text-[var(--vc-text-muted)] hover:bg-[var(--vc-panel-elevated)] hover:text-white cursor-pointer"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Закрыть</span>
              </button>
            </div>

            <div className="relative">
              <label htmlFor="phrase-bank-search" className="sr-only">
                Поиск по копилке фраз
              </label>
              <Search
                className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[var(--vc-text-dim)]"
                aria-hidden="true"
              />
              <input
                id="phrase-bank-search"
                type="search"
                value={phraseQuery}
                onChange={(e) => setPhraseQuery(e.target.value)}
                placeholder="Найти фразу про лимиты, жука, прод или чай..."
                className="vc-input w-full rounded-lg border-[var(--vc-border)] bg-[var(--vc-panel)] py-1.5 pr-8 pl-8 text-xs"
              />
              {phraseQuery && (
                <button
                  type="button"
                  onClick={() => setPhraseQuery("")}
                  aria-label="Очистить поиск по фразам"
                  className="absolute top-1/2 right-1.5 inline-flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-md text-[var(--vc-text-muted)] hover:text-white cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </div>

            {filteredPhrases.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-[var(--vc-border)] bg-[var(--vc-panel)] px-3 py-5 text-center">
                <p className="text-xs text-[var(--vc-text-muted)]">
                  По этому запросу фраз не нашлось
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setPhraseCategory("all");
                    setPhraseQuery("");
                  }}
                  className="min-h-[28px] rounded-md border border-[var(--vc-border-strong)] bg-[var(--vc-panel-elevated)] px-2.5 py-1 text-xs font-medium text-[var(--vc-text)] hover:border-[var(--vc-accent-border)] cursor-pointer"
                >
                  Показать все фразы
                </button>
              </div>
            ) : (
              <div className="grid max-h-[228px] grid-cols-1 gap-1.5 overflow-y-auto pr-1">
                {filteredPhrases.map((phrase) => {
                  const isSelected =
                    activity.details.trim() === phrase.details &&
                    activity.state.trim() === phrase.state;
                  return (
                    <button
                      key={phrase.id}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() =>
                        update({
                          details: phrase.details,
                          state: phrase.state,
                        })
                      }
                      className={`flex items-start justify-between gap-2.5 rounded-lg border px-3 py-2 text-left transition-colors cursor-pointer ${
                        isSelected
                          ? "border-[var(--vc-accent)] bg-[var(--vc-accent-soft)]"
                          : "border-[var(--vc-border)] bg-[var(--vc-panel)] hover:border-[var(--vc-border-strong)] hover:bg-[#191D27]"
                      }`}
                    >
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-xs font-semibold text-[var(--vc-text)]">
                            {phrase.details}
                          </span>
                          <span className="rounded border border-[var(--vc-border)] bg-[var(--vc-input)] px-1.5 py-0.2 text-[10px] text-[var(--vc-text-muted)]">
                            {formatPhraseCategoryLabel(phrase.category)}
                          </span>
                        </div>
                        <div className="text-[11px] leading-snug text-[#B9C2D2]">
                          {phrase.state}
                        </div>
                      </div>
                      {isSelected && (
                        <Check
                          className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--vc-accent-text)]"
                          aria-hidden="true"
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        <div>
          <div className="mb-1 flex items-center justify-between">
            <label
              htmlFor="field-details"
              className="text-xs font-medium text-[#D8DEE9]"
            >
              Заголовок статуса (Details)
            </label>
            <span className="font-mono-num text-[11px] text-[var(--vc-text-muted)]">
              {activity.details.length}/128
            </span>
          </div>
          <input
            id="field-details"
            type="text"
            maxLength={128}
            value={activity.details}
            onChange={(e) => update({ details: e.target.value })}
            placeholder="Например: Молю жука-лимитоеда не съедать мои лимиты"
            className="vc-input w-full rounded-lg px-3 py-2 text-sm"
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
            <span className="font-mono-num text-[11px] text-[var(--vc-text-muted)]">
              {activity.state.length}/128
            </span>
          </div>
          <textarea
            id="field-state"
            rows={2}
            maxLength={128}
            value={activity.state}
            onChange={(e) => update({ state: e.target.value })}
            placeholder="Например: Осталось 3% квоты до ресета, дышу через раз и пишу промпт одним словом"
            className="vc-input w-full resize-none rounded-lg px-3 py-2 text-sm"
          />
        </div>
      </div>

      {/* Images section */}
      <div className="space-y-3 border-t border-[var(--vc-border)] pt-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ImageIcon
              className="h-4 w-4 text-[var(--vc-accent-text)]"
              aria-hidden="true"
            />
            <h3 className="text-xs font-semibold text-[var(--vc-text)]">
              Обложка и мини-значок
            </h3>
          </div>
          <span className="text-[11px] text-[var(--vc-text-muted)]">
            PNG, JPG, WebP и GIF — прямой URL, загрузка с ПК или галерея
          </span>
        </div>

        {/* Large Image */}
        <div className="space-y-2">
          <label
            htmlFor="field-large-img"
            className="block text-xs font-medium text-[#CFD6E4]"
          >
            Основная обложка
          </label>
          <div className="flex flex-wrap gap-2">
            <div className="relative min-w-[200px] flex-1">
              <input
                id="field-large-img"
                type="url"
                value={activity.large_image}
                onChange={(e) => update({ large_image: e.target.value })}
                placeholder="https://... (прямая ссылка на картинку или GIF)"
                className="vc-input w-full rounded-lg py-2 pr-8 pl-3 text-xs"
              />
              {activity.large_image && (
                <button
                  type="button"
                  onClick={() => update({ large_image: "", large_text: "" })}
                  aria-label="Убрать основную картинку"
                  title="Убрать картинку"
                  className="absolute top-1/2 right-1.5 inline-flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-md text-[var(--vc-text-muted)] hover:bg-[var(--vc-panel-elevated)] hover:text-white cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
            <button
              type="button"
              disabled={uploadingSlot !== null}
              onClick={() => void handlePickLocalImage("large")}
              className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-[var(--vc-border-strong)] bg-[var(--vc-panel-elevated)] px-3 py-1.5 text-xs font-medium text-[#E4E8F2] transition-colors hover:border-[var(--vc-accent-border)] hover:text-white cursor-pointer disabled:opacity-50"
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
              aria-expanded={galleryTarget === "large"}
              onClick={() => openGalleryFor("large")}
              className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                galleryTarget === "large"
                  ? "vc-pill-active"
                  : "border-[var(--vc-border-strong)] bg-[var(--vc-panel-elevated)] text-[#E4E8F2] hover:border-[var(--vc-accent-border)]"
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Галерея ({LARGE_GALLERY_ITEMS.length})</span>
            </button>
          </div>

          {largeUrlWarning && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-[#F0B232]/35 bg-[#F0B232]/10 px-2.5 py-1.5 text-[11px] text-[#FDE09B]"
            >
              <AlertTriangle
                className="mt-0.5 h-3.5 w-3.5 shrink-0"
                aria-hidden="true"
              />
              <span>{largeUrlWarning}</span>
            </div>
          )}

          <input
            type="text"
            maxLength={128}
            aria-label="Подпись при наведении на основную обложку"
            value={activity.large_text}
            onChange={(e) => update({ large_text: e.target.value })}
            placeholder="Подпись при наведении на обложку (необязательно)"
            className="vc-input w-full rounded-lg px-3 py-1.5 text-xs"
          />
        </div>

        {/* Small Badge */}
        <div className="space-y-2">
          <label
            htmlFor="field-small-img"
            className="block text-xs font-medium text-[#CFD6E4]"
          >
            Мини-значок в углу (необязательно)
          </label>
          <div className="flex flex-wrap gap-2">
            <div className="relative min-w-[200px] flex-1">
              <input
                id="field-small-img"
                type="url"
                value={activity.small_image}
                onChange={(e) => update({ small_image: e.target.value })}
                placeholder="Оставьте пустым или укажите прямую ссылку на мини-значок"
                className="vc-input w-full rounded-lg py-2 pr-8 pl-3 text-xs"
              />
              {activity.small_image && (
                <button
                  type="button"
                  onClick={() => update({ small_image: "", small_text: "" })}
                  aria-label="Убрать мини-значок"
                  title="Убрать мини-значок"
                  className="absolute top-1/2 right-1.5 inline-flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-md text-[var(--vc-text-muted)] hover:bg-[var(--vc-panel-elevated)] hover:text-white cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
            <button
              type="button"
              disabled={uploadingSlot !== null}
              onClick={() => void handlePickLocalImage("small")}
              className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-[var(--vc-border-strong)] bg-[var(--vc-panel-elevated)] px-3 py-1.5 text-xs font-medium text-[#E4E8F2] transition-colors hover:border-[var(--vc-accent-border)] hover:text-white cursor-pointer disabled:opacity-50"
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
              aria-expanded={galleryTarget === "small"}
              onClick={() => openGalleryFor("small")}
              className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                galleryTarget === "small"
                  ? "vc-pill-active"
                  : "border-[var(--vc-border-strong)] bg-[var(--vc-panel-elevated)] text-[#E4E8F2] hover:border-[var(--vc-accent-border)]"
              }`}
            >
              <span>Значки ({BADGE_GALLERY_ITEMS.length})</span>
            </button>
          </div>

          {smallUrlWarning && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-[#F0B232]/35 bg-[#F0B232]/10 px-2.5 py-1.5 text-[11px] text-[#FDE09B]"
            >
              <AlertTriangle
                className="mt-0.5 h-3.5 w-3.5 shrink-0"
                aria-hidden="true"
              />
              <span>{smallUrlWarning}</span>
            </div>
          )}

          {activity.small_image.trim() ? (
            <input
              type="text"
              maxLength={128}
              aria-label="Подпись при наведении на мини-значок"
              value={activity.small_text}
              onChange={(e) => update({ small_text: e.target.value })}
              placeholder="Подпись при наведении на мини-значок"
              className="vc-input w-full rounded-lg px-3 py-1.5 text-xs"
            />
          ) : null}
        </div>

        {/* Inline Visual Gallery Picker with Обложки / Значки filter tabs */}
        {galleryTarget && (
          <div
            role="region"
            aria-label="Галерея встроенных обложек и значков"
            className="rounded-xl border border-[var(--vc-border-strong)] bg-[var(--vc-input)] p-3"
          >
            <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-[var(--vc-text)]">
                  {galleryTarget === "large"
                    ? "Выбор основной обложки"
                    : "Выбор мини-значка"}
                </span>
                <div
                  role="tablist"
                  aria-label="Разделы галереи"
                  className="inline-flex rounded-lg border border-[var(--vc-border)] bg-[var(--vc-panel)] p-0.5"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={galleryFilter === "large"}
                    onClick={() => setGalleryFilter("large")}
                    className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                      galleryFilter === "large"
                        ? "vc-pill-active border"
                        : "border border-transparent text-[var(--vc-text-muted)] hover:text-white"
                    }`}
                  >
                    Обложки ({LARGE_GALLERY_ITEMS.length})
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={galleryFilter === "badge"}
                    onClick={() => setGalleryFilter("badge")}
                    className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                      galleryFilter === "badge"
                        ? "vc-pill-active border"
                        : "border border-transparent text-[var(--vc-text-muted)] hover:text-white"
                    }`}
                  >
                    Значки ({BADGE_GALLERY_ITEMS.length})
                  </button>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setGalleryTarget(null)}
                aria-label="Закрыть галерею"
                className="inline-flex min-h-[28px] items-center gap-1 rounded-md px-2 text-xs text-[var(--vc-text-muted)] hover:bg-[var(--vc-panel-elevated)] hover:text-white cursor-pointer"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Закрыть</span>
              </button>
            </div>

            <div className="grid max-h-[210px] grid-cols-3 gap-2 overflow-y-auto pr-1 sm:grid-cols-5">
              {galleryItems.map((item) => {
                const current =
                  galleryTarget === "large"
                    ? activity.large_image
                    : activity.small_image;
                const active = current === item.remoteUrl;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={active}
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
                        ? "border-[var(--vc-accent)] bg-[var(--vc-accent-soft)]"
                        : "border-[var(--vc-border)] bg-[var(--vc-panel)] hover:border-[var(--vc-border-strong)]"
                    }`}
                  >
                    <img
                      src={item.localPreview}
                      alt={item.title}
                      decoding="async"
                      loading="lazy"
                      className={`h-12 w-12 object-cover ${
                        item.kind === "badge" ? "rounded-full" : "rounded-lg"
                      }`}
                    />
                    <span className="line-clamp-1 text-[11px] text-[#D8DEE9]">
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
      <div className="border-t border-[var(--vc-border)] pt-3.5">
        <div
          role="tablist"
          aria-label="Дополнительные настройки статуса"
          className="mb-3.5 flex flex-wrap gap-1.5"
        >
          {(
            [
              { id: "behavior", label: "Тип, таймер и группа", icon: Clock },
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
                    ? "vc-pill-active font-semibold"
                    : "border-[var(--vc-border)] bg-[var(--vc-input)] text-[var(--vc-text-muted)] hover:border-[var(--vc-border-strong)] hover:text-[var(--vc-text)]"
                }`}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Tab 1: Segmented Activity Type, Display Mode, Timer & Party Size */}
        {activeTab === "behavior" && (
          <div className="space-y-3.5">
            <div>
              <span
                id="activity-type-label"
                className="mb-1.5 block text-xs font-medium text-[#CFD6E4]"
              >
                Тип активности
              </span>
              <div
                role="radiogroup"
                aria-labelledby="activity-type-label"
                className="grid grid-cols-2 gap-1.5 rounded-lg border border-[var(--vc-border)] bg-[var(--vc-input)] p-1 sm:grid-cols-4"
              >
                {ACTIVITY_TYPES.map((t) => {
                  const selected = activity.activity_type === t.value;
                  return (
                    <button
                      key={t.value}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => update({ activity_type: t.value })}
                      className={`min-h-[32px] rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                        selected
                          ? "vc-btn-primary font-semibold"
                          : "text-[var(--vc-text-muted)] hover:bg-[var(--vc-panel-elevated)] hover:text-[var(--vc-text)]"
                      }`}
                    >
                      {t.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="select-status-display"
                  className="mb-1 block text-xs font-medium text-[#CFD6E4]"
                >
                  Что показывать в списке участников
                </label>
                <select
                  id="select-status-display"
                  value={activity.status_display_type}
                  onChange={(e) =>
                    update({ status_display_type: Number(e.target.value) })
                  }
                  className="vc-input w-full rounded-lg px-3 py-2 text-xs"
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
                  className="mb-1 block text-xs font-medium text-[#CFD6E4]"
                >
                  Таймер статуса
                </label>
                <select
                  id="select-timer-mode"
                  value={activity.timestamp_mode}
                  onChange={(e) =>
                    update({ timestamp_mode: e.target.value as TimestampMode })
                  }
                  className="vc-input w-full rounded-lg px-3 py-2 text-xs"
                >
                  <option value="elapsed">Считать с момента запуска</option>
                  <option value="custom_backdate">
                    Уже N часов подряд (назад)
                  </option>
                  <option value="countdown">Обратный отсчет</option>
                  <option value="none">Без таймера</option>
                </select>
              </div>
            </div>

            {activity.timestamp_mode === "custom_backdate" && (
              <div className="rounded-lg border border-[var(--vc-border)] bg-[var(--vc-input)] p-3">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <label
                    htmlFor="input-backdate-hours"
                    className="text-xs font-medium text-[#CFD6E4]"
                  >
                    Сколько часов уже идет статус
                  </label>
                  <div
                    role="group"
                    aria-label="Быстрый выбор часов назад"
                    className="flex flex-wrap gap-1"
                  >
                    {BACKDATE_QUICK_HOURS.map((h) => {
                      const active = activity.backdate_hours === h;
                      return (
                        <button
                          key={h}
                          type="button"
                          aria-pressed={active}
                          onClick={() => update({ backdate_hours: h })}
                          className={`font-mono-num min-h-[26px] rounded-md border px-2 py-0.5 text-xs font-medium transition-colors cursor-pointer ${
                            active
                              ? "vc-pill-active"
                              : "border-[var(--vc-border)] bg-[var(--vc-panel)] text-[var(--vc-text-muted)] hover:border-[var(--vc-border-strong)] hover:text-white"
                          }`}
                        >
                          {h}ч
                        </button>
                      );
                    })}
                  </div>
                </div>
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
                  className="font-mono-num vc-input w-full rounded-lg px-3 py-1.5 text-xs"
                />
              </div>
            )}

            {activity.timestamp_mode === "countdown" && (
              <div className="rounded-lg border border-[var(--vc-border)] bg-[var(--vc-input)] p-3">
                <label
                  htmlFor="input-countdown-min"
                  className="mb-1.5 block text-xs font-medium text-[#CFD6E4]"
                >
                  Длительность обратного отсчета (минут)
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
                  className="font-mono-num vc-input w-full rounded-lg px-3 py-1.5 text-xs"
                />
              </div>
            )}

            {/* Party Size Controls */}
            <div className="rounded-lg border border-[var(--vc-border)] bg-[var(--vc-input)] p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Users
                    className="h-3.5 w-3.5 text-[var(--vc-accent-text)]"
                    aria-hidden="true"
                  />
                  <span className="text-xs font-medium text-[#CFD6E4]">
                    Счетчик группы (Party)
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <label htmlFor="input-party-size" className="text-xs text-[var(--vc-text-muted)]">
                    Группа:
                  </label>
                  <input
                    id="input-party-size"
                    type="number"
                    min={0}
                    max={999}
                    aria-label="Текущее число участников в группе"
                    value={activity.party_size}
                    onChange={(e) => handlePartySizeChange(e.target.value)}
                    className="font-mono-num vc-input w-16 rounded-md px-2 py-1 text-center text-xs"
                  />
                  <label htmlFor="input-party-max" className="text-xs text-[var(--vc-text-muted)]">
                    из
                  </label>
                  <input
                    id="input-party-max"
                    type="number"
                    min={0}
                    max={999}
                    aria-label="Максимум участников в группе"
                    value={activity.party_max}
                    onChange={(e) => handlePartyMaxChange(e.target.value)}
                    className="font-mono-num vc-input w-16 rounded-md px-2 py-1 text-center text-xs"
                  />

                  {(activity.party_size > 0 || activity.party_max > 0) && (
                    <button
                      type="button"
                      onClick={() => update({ party_size: 0, party_max: 0 })}
                      className="min-h-[26px] rounded-md border border-[var(--vc-border)] bg-[var(--vc-panel)] px-2 text-[11px] text-[var(--vc-text-muted)] hover:border-[var(--vc-border-strong)] hover:text-white cursor-pointer"
                    >
                      Выкл
                    </button>
                  )}
                </div>
              </div>

              {partyInvalid ? (
                <p
                  role="alert"
                  className="mt-2 text-[11px] text-[#FDE09B]"
                >
                  Максимум участников автоматически подстроится под текущее число при отправке в Discord.
                </p>
              ) : (
                <p className="mt-1.5 text-[11px] text-[var(--vc-text-muted)]">
                  Оставьте 0, чтобы скрыть счетчик. Например: 5 из 5 отобразится рядом с описанием в карточке Discord.
                </p>
              )}
            </div>
          </div>
        )}

        {/* Tab 2: Buttons */}
        {activeTab === "buttons" && (
          <div className="space-y-2.5">
            {activity.buttons.map((btn, idx) => {
              const urlTrim = btn.url.trim();
              const hasLabel = btn.label.trim().length > 0;
              const urlValid =
                urlTrim.startsWith("https://") || urlTrim.startsWith("http://");
              const showUrlHint =
                urlTrim.length > 0 && urlTrim !== "https://" && !urlValid;

              return (
                <div
                  key={idx}
                  className="space-y-1.5 rounded-lg border border-[var(--vc-border)] bg-[var(--vc-input)] p-2.5"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      maxLength={32}
                      aria-label={`Текст кнопки ${idx + 1}`}
                      value={btn.label}
                      onChange={(e) =>
                        updateButton(idx, { label: e.target.value })
                      }
                      placeholder="Текст кнопки (до 32 символов)"
                      className="vc-input min-w-[140px] flex-1 rounded-md px-2.5 py-1.5 text-xs"
                    />
                    <input
                      type="url"
                      aria-label={`Ссылка кнопки ${idx + 1}`}
                      value={btn.url}
                      onChange={(e) =>
                        updateButton(idx, { url: e.target.value })
                      }
                      placeholder="https://example.com"
                      className="vc-input min-w-[180px] flex-[1.4] rounded-md px-2.5 py-1.5 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => removeButton(idx)}
                      aria-label={`Удалить кнопку ${idx + 1}`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[#49292D] bg-[#241619] text-[#FFB5B7] hover:border-[#ED4245] hover:text-white cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                  {(showUrlHint || (hasLabel && urlTrim === "https://")) && (
                    <p className="text-[11px] text-[#FDE09B]">
                      {showUrlHint
                        ? "Ссылка должна начинаться с https:// или http://"
                        : "Укажите полный адрес ссылки, чтобы кнопка отображалась в Discord"}
                    </p>
                  )}
                </div>
              );
            })}

            {activity.buttons.length < 2 && (
              <button
                type="button"
                onClick={addButton}
                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-dashed border-[var(--vc-border-strong)] bg-[var(--vc-input)] px-3 py-1.5 text-xs font-medium text-[#CFD6E4] transition-colors hover:border-[var(--vc-accent)] hover:text-white cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Добавить кнопку ({activity.buttons.length}/2)</span>
              </button>
            )}

            <p className="text-[11px] text-[var(--vc-text-muted)]">
              В клиенте Discord кнопки на собственной карточке кликабельны только для других пользователей — в предпросмотре справа их можно проверить сразу.
            </p>
          </div>
        )}

        {/* Tab 3: Discord App ID */}
        {activeTab === "app" && (
          <div className="space-y-3">
            <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
              {KNOWN_DISCORD_APPS.map((app) => {
                const selected = activity.client_id.trim() === app.id;
                return (
                  <button
                    key={app.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => {
                      update({ client_id: app.id });
                      setLookedUpApp(null);
                      onAppNameResolved(app.name);
                    }}
                    className={`flex items-center justify-between gap-2 rounded-lg border px-2.5 py-2 text-left text-xs transition-colors cursor-pointer ${
                      selected
                        ? "vc-pill-active"
                        : "border-[var(--vc-border)] bg-[var(--vc-input)] text-[#CFD6E4] hover:border-[var(--vc-border-strong)] hover:text-white"
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="truncate font-medium">{app.name}</div>
                      <div className="truncate text-[10px] text-[var(--vc-text-muted)]">
                        {app.hint}
                      </div>
                    </div>
                    {selected && (
                      <Check
                        className="h-3.5 w-3.5 shrink-0"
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
                className="mb-1 block text-xs font-medium text-[#CFD6E4]"
              >
                Свой Discord Application ID (17–20 цифр)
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
                  className="font-mono-num vc-input flex-1 rounded-lg px-3 py-2 text-xs"
                />
                <button
                  type="button"
                  disabled={lookingUpApp}
                  onClick={() => void handleLookupApp()}
                  className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-[var(--vc-border-strong)] bg-[var(--vc-panel-elevated)] px-3 py-1.5 text-xs font-medium text-[#E4E8F2] hover:border-[var(--vc-accent-border)] hover:text-white cursor-pointer disabled:opacity-50"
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
              <p className="mt-1.5 text-[11px] text-[var(--vc-text-muted)]">
                Все 8 встроенных ID работают сразу без настройки. Свой ID нужен только для уникального названия игры в шапке карточки (Discord Developer Portal).
              </p>
            </div>
          </div>
        )}
      </div>
    </section>
  );
});
