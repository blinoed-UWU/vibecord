import {
  type RefObject,
  memo,
  useDeferredValue,
  useMemo,
  useState,
} from "react";
import {
  Copy,
  Download,
  Pencil,
  Plus,
  RotateCcw,
  Save,
  Search,
  Star,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import {
  PRESET_CATEGORY_FILTERS,
  type PresetFilterId,
  resolvePreviewImageSrc,
} from "../constants";
import type { Preset } from "../types";

interface PresetStripProps {
  presets: Preset[];
  activePresetId: string;
  hasUnsavedChanges: boolean;
  searchInputRef: RefObject<HTMLInputElement | null>;
  onSelect: (presetId: string) => void;
  onToggleFavorite: (presetId: string) => void;
  onCreateNew: () => void;
  onSaveToActive: () => void;
  onRenameActive: () => void;
  onDuplicateActive: () => void;
  onExportPresets: () => void;
  onImportPresets: () => void;
  onDeleteActive: () => void;
  onResetBuiltin: () => void;
}

export const PresetStrip = memo(function PresetStrip({
  presets,
  activePresetId,
  hasUnsavedChanges,
  searchInputRef,
  onSelect,
  onToggleFavorite,
  onCreateNew,
  onSaveToActive,
  onRenameActive,
  onDuplicateActive,
  onExportPresets,
  onImportPresets,
  onDeleteActive,
  onResetBuiltin,
}: PresetStripProps) {
  const [filter, setFilter] = useState<PresetFilterId>("all");
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query);

  const activePreset = useMemo(
    () => presets.find((p) => p.id === activePresetId) ?? null,
    [presets, activePresetId],
  );

  const filteredPresets = useMemo(() => {
    const q = deferredQuery.trim().toLowerCase();
    return presets.filter((preset) => {
      if (filter === "favorites" && !preset.favorite) return false;
      if (filter === "custom" && preset.builtin && preset.category !== "custom") {
        return false;
      }
      if (
        filter !== "all" &&
        filter !== "favorites" &&
        filter !== "custom" &&
        preset.category !== filter
      ) {
        return false;
      }

      if (!q) return true;
      return (
        preset.name.toLowerCase().includes(q) ||
        preset.activity.details.toLowerCase().includes(q) ||
        preset.activity.state.toLowerCase().includes(q)
      );
    });
  }, [presets, filter, deferredQuery]);

  const favoriteCount = useMemo(
    () => presets.filter((p) => p.favorite).length,
    [presets],
  );

  return (
    <section
      aria-label="Пресеты статусов"
      className="rounded-xl border border-[var(--vc-border)] bg-[var(--vc-panel)] p-4"
    >
      {/* Top Row: Title + Primary Save/New */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-semibold text-[var(--vc-text)]">
              Библиотека пресетов
            </h2>
            <span className="font-mono-num rounded-md bg-[var(--vc-panel-elevated)] px-1.5 py-0.5 text-[11px] text-[var(--vc-text-muted)]">
              {presets.length}
            </span>
          </div>
          <p className="text-xs text-[var(--vc-text-muted)]">
            Клик по пресету сразу применяет его, если статус активен
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={onCreateNew}
            className="inline-flex min-h-[32px] items-center gap-1.5 rounded-lg border border-[var(--vc-border-strong)] bg-[var(--vc-panel-elevated)] px-2.5 py-1 text-xs font-medium text-[#E4E8F2] transition-colors hover:border-[var(--vc-accent-border)] hover:text-white cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Новый</span>
          </button>

          <button
            type="button"
            onClick={onSaveToActive}
            disabled={!activePreset}
            title="Сохранить изменения в активный пресет (Ctrl+S)"
            className={`inline-flex min-h-[32px] items-center gap-1.5 rounded-lg border px-3 py-1 text-xs font-medium transition-colors cursor-pointer disabled:opacity-45 ${
              hasUnsavedChanges
                ? "vc-pill-active font-semibold"
                : "border-[var(--vc-border)] bg-[var(--vc-panel-elevated)] text-[#C6CEDE] hover:border-[var(--vc-border-strong)] hover:text-white"
            }`}
          >
            <Save className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{hasUnsavedChanges ? "Сохранить*" : "Сохранить"}</span>
          </button>
        </div>
      </div>

      {/* Filter Pills + Compact Search (Ctrl+K) */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div
          role="group"
          aria-label="Фильтр пресетов по категориям"
          className="flex flex-wrap items-center gap-1"
        >
          {PRESET_CATEGORY_FILTERS.map((cat) => {
            const active = filter === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                aria-pressed={active}
                onClick={() => setFilter(cat.id)}
                className={`inline-flex min-h-[28px] items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? "vc-pill-active"
                    : "border-transparent bg-[var(--vc-input)] text-[var(--vc-text-muted)] hover:border-[var(--vc-border)] hover:text-[var(--vc-text)]"
                }`}
              >
                {cat.id === "favorites" ? (
                  <Star
                    className={`h-3 w-3 ${
                      active ? "fill-current" : "text-[#F0B232]"
                    }`}
                    aria-hidden="true"
                  />
                ) : null}
                <span>{cat.label}</span>
                {cat.id === "favorites" && favoriteCount > 0 ? (
                  <span className="font-mono-num text-[10px] opacity-85">
                    {favoriteCount}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>

        <div className="relative min-w-[170px] flex-1 sm:max-w-[220px]">
          <label htmlFor="preset-search" className="sr-only">
            Поиск по пресетам
          </label>
          <Search
            className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[var(--vc-text-dim)]"
            aria-hidden="true"
          />
          <input
            ref={searchInputRef}
            id="preset-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Поиск (Ctrl+K)"
            className="vc-input w-full rounded-lg py-1.5 pr-7 pl-8 text-xs"
          />
          {query ? (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Очистить поиск пресетов"
              className="absolute top-1/2 right-1.5 inline-flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-md text-[var(--vc-text-muted)] hover:text-white cursor-pointer"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          ) : null}
        </div>
      </div>

      {/* Preset Cards Grid */}
      {filteredPresets.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-[var(--vc-border-strong)] bg-[var(--vc-input)] px-4 py-6 text-center">
          <p className="text-xs text-[var(--vc-text-muted)]">
            По текущему фильтру пресетов не найдено
          </p>
          <button
            type="button"
            onClick={() => {
              setFilter("all");
              setQuery("");
            }}
            className="inline-flex min-h-[30px] items-center rounded-lg border border-[var(--vc-border-strong)] bg-[var(--vc-panel-elevated)] px-3 py-1 text-xs font-medium text-[var(--vc-text)] hover:border-[var(--vc-accent-border)] cursor-pointer"
          >
            Показать все пресеты
          </button>
        </div>
      ) : (
        <div
          role="list"
          aria-label="Список пресетов"
          className="grid max-h-[186px] grid-cols-1 gap-2 overflow-y-auto pr-1 sm:grid-cols-2"
        >
          {filteredPresets.map((preset) => {
            const isSelected = preset.id === activePresetId;
            const thumb = resolvePreviewImageSrc(preset.activity.large_image);
            return (
              <div
                key={preset.id}
                role="listitem"
                className={`relative flex items-center rounded-lg border transition-colors ${
                  isSelected
                    ? "border-[var(--vc-accent)] bg-[var(--vc-accent-soft)]"
                    : "border-[var(--vc-border)] bg-[var(--vc-input)] hover:border-[var(--vc-border-strong)] hover:bg-[#141720]"
                }`}
              >
                <button
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => onSelect(preset.id)}
                  className="flex min-w-0 flex-1 items-center gap-2.5 rounded-lg p-2 pr-9 text-left cursor-pointer"
                >
                  <div className="h-9 w-9 shrink-0 overflow-hidden rounded-md border border-[var(--vc-border)] bg-[var(--vc-card-ink)]">
                    {thumb ? (
                      <img
                        src={thumb}
                        alt=""
                        aria-hidden="true"
                        decoding="async"
                        loading="lazy"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-xs font-semibold text-[var(--vc-text-dim)]">
                        {preset.name.slice(0, 2)}
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-xs font-semibold text-[var(--vc-text)]">
                      {preset.name}
                    </div>
                    <div className="truncate text-[11px] text-[var(--vc-text-muted)]">
                      {preset.activity.details || "Без заголовка"}
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  aria-pressed={preset.favorite}
                  aria-label={
                    preset.favorite
                      ? `Убрать из избранного: ${preset.name}`
                      : `Добавить в избранное: ${preset.name}`
                  }
                  title={
                    preset.favorite
                      ? "Убрать из избранного"
                      : "Добавить в избранное"
                  }
                  onClick={() => onToggleFavorite(preset.id)}
                  className={`absolute top-1/2 right-1.5 inline-flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md transition-colors cursor-pointer ${
                    preset.favorite
                      ? "text-[#F0B232] hover:bg-[#F0B232]/15"
                      : "text-[var(--vc-text-dim)] hover:bg-[var(--vc-panel-elevated)] hover:text-[#F0B232]"
                  }`}
                >
                  <Star
                    className={`h-3.5 w-3.5 ${
                      preset.favorite ? "fill-[#F0B232]" : ""
                    }`}
                    aria-hidden="true"
                  />
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Utility Action Bar */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--vc-border)] pt-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            disabled={!activePreset}
            onClick={onRenameActive}
            className="inline-flex min-h-[28px] items-center gap-1.5 rounded-md border border-[var(--vc-border)] bg-[var(--vc-input)] px-2.5 py-1 text-xs font-medium text-[#CFD6E4] transition-colors hover:border-[var(--vc-border-strong)] hover:text-white cursor-pointer disabled:opacity-45"
          >
            <Pencil className="h-3 w-3" aria-hidden="true" />
            <span>Переименовать</span>
          </button>

          <button
            type="button"
            disabled={!activePreset}
            onClick={onDuplicateActive}
            className="inline-flex min-h-[28px] items-center gap-1.5 rounded-md border border-[var(--vc-border)] bg-[var(--vc-input)] px-2.5 py-1 text-xs font-medium text-[#CFD6E4] transition-colors hover:border-[var(--vc-border-strong)] hover:text-white cursor-pointer disabled:opacity-45"
          >
            <Copy className="h-3 w-3" aria-hidden="true" />
            <span>Дублировать</span>
          </button>

          {activePreset?.builtin ? (
            <button
              type="button"
              onClick={onResetBuiltin}
              title="Вернуть заводские поля встроенного пресета"
              className="inline-flex min-h-[28px] items-center gap-1.5 rounded-md border border-[var(--vc-border)] bg-[var(--vc-input)] px-2.5 py-1 text-xs font-medium text-[#CFD6E4] transition-colors hover:border-[var(--vc-border-strong)] hover:text-white cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              <span>Сбросить</span>
            </button>
          ) : (
            <button
              type="button"
              disabled={!activePreset}
              onClick={onDeleteActive}
              className="inline-flex min-h-[28px] items-center gap-1.5 rounded-md border border-[#49292D] bg-[#241619] px-2.5 py-1 text-xs font-medium text-[#FFB5B7] transition-colors hover:border-[#ED4245] hover:text-white cursor-pointer disabled:opacity-45"
            >
              <Trash2 className="h-3 w-3" aria-hidden="true" />
              <span>Удалить</span>
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={onExportPresets}
            title="Сохранить пресеты в JSON-файл"
            className="inline-flex min-h-[28px] items-center gap-1.5 rounded-md border border-[var(--vc-border)] bg-[var(--vc-input)] px-2.5 py-1 text-xs font-medium text-[#CFD6E4] transition-colors hover:border-[var(--vc-border-strong)] hover:text-white cursor-pointer"
          >
            <Download className="h-3 w-3" aria-hidden="true" />
            <span>Экспорт JSON</span>
          </button>

          <button
            type="button"
            onClick={onImportPresets}
            title="Импортировать пресеты из JSON-файла"
            className="inline-flex min-h-[28px] items-center gap-1.5 rounded-md border border-[var(--vc-border)] bg-[var(--vc-input)] px-2.5 py-1 text-xs font-medium text-[#CFD6E4] transition-colors hover:border-[var(--vc-border-strong)] hover:text-white cursor-pointer"
          >
            <Upload className="h-3 w-3" aria-hidden="true" />
            <span>Импорт JSON</span>
          </button>
        </div>
      </div>
    </section>
  );
});
