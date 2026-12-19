import { memo, useMemo } from "react";
import {
  Check,
  Clock,
  ListOrdered,
  Shuffle,
  SkipForward,
  Sparkles,
  Star,
} from "lucide-react";
import {
  ROTATION_INTERVAL_CHIPS,
  formatCategoryLabel,
  resolvePreviewImageSrc,
} from "../constants";
import type { Preset, RotationConfig } from "../types";

interface RotationPanelProps {
  presets: Preset[];
  activePresetId: string;
  rotation: RotationConfig;
  isConnected: boolean;
  onUpdateRotation: (next: RotationConfig) => void;
  onTriggerNext: () => void;
}

const AI_PACK_IDS = [
  "limit_bug",
  "antigravity_swarm",
  "vibecode",
  "gemini_vibe",
  "claude_vibe",
] as const;

export const RotationPanel = memo(function RotationPanel({
  presets,
  activePresetId,
  rotation,
  isConnected,
  onUpdateRotation,
  onTriggerNext,
}: RotationPanelProps) {
  const selectedSet = useMemo(
    () => new Set(rotation.preset_ids),
    [rotation.preset_ids],
  );
  const selectedCount = useMemo(
    () => presets.filter((p) => selectedSet.has(p.id)).length,
    [presets, selectedSet],
  );

  const update = (patch: Partial<RotationConfig>) => {
    onUpdateRotation({ ...rotation, ...patch });
  };

  const togglePresetInRotation = (presetId: string) => {
    const nextIds = selectedSet.has(presetId)
      ? rotation.preset_ids.filter((id) => id !== presetId)
      : [...rotation.preset_ids, presetId];
    update({ preset_ids: nextIds });
  };

  const selectFavorites = () => {
    const favIds = presets.filter((p) => p.favorite).map((p) => p.id);
    update({ preset_ids: favIds });
  };

  const selectAiPack = () => {
    const presetIdsSet = new Set(presets.map((p) => p.id));
    const existing = AI_PACK_IDS.filter((id) => presetIdsSet.has(id));
    update({ preset_ids: existing });
  };

  const selectAll = () => {
    update({ preset_ids: presets.map((p) => p.id) });
  };

  const favoriteCount = useMemo(
    () => presets.filter((p) => p.favorite).length,
    [presets],
  );

  return (
    <section
      aria-label="Автосмена пресетов"
      className="space-y-4 rounded-xl border border-[var(--vc-border)] bg-[var(--vc-panel)] p-4"
    >
      {/* Master Enable Header */}
      <div className="flex items-start justify-between gap-4 border-b border-[var(--vc-border)] pb-3.5">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-semibold text-[var(--vc-text)]">
              Автоматическая смена статусов
            </h2>
            <span
              className={`rounded-full border px-2 py-0.5 text-[11px] font-medium ${
                rotation.enabled
                  ? "border-[#23A55A]/40 bg-[#23A55A]/15 text-[#9DF0BE]"
                  : "border-[var(--vc-border)] bg-[var(--vc-input)] text-[var(--vc-text-muted)]"
              }`}
            >
              {rotation.enabled ? "Включена" : "Выключена"}
            </span>
          </div>
          <p className="mt-0.5 text-xs text-[var(--vc-text-muted)]">
            Фоновый таймер сам переключает выбранные пресеты, пока Discord подключен
          </p>
        </div>

        <button
          id="rotation-enabled-switch"
          type="button"
          role="switch"
          aria-checked={rotation.enabled}
          aria-label="Включить автоматическую смену пресетов"
          onClick={() => update({ enabled: !rotation.enabled })}
          className={`relative mt-0.5 inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors cursor-pointer ${
            rotation.enabled
              ? "border-[var(--vc-accent)] bg-[var(--vc-accent-btn)]"
              : "border-[var(--vc-border-strong)] bg-[var(--vc-input)]"
          }`}
        >
          <span
            aria-hidden="true"
            className={`inline-block h-4 w-4 rounded-full bg-white transition-transform ${
              rotation.enabled ? "translate-x-5" : "translate-x-1"
            }`}
          />
        </button>
      </div>

      {/* Interval & Order Controls */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="rounded-lg border border-[var(--vc-border)] bg-[var(--vc-input)] p-3">
          <div className="mb-2 flex items-center gap-1.5 text-xs font-medium text-[#D8DEE9]">
            <Clock
              className="h-3.5 w-3.5 text-[var(--vc-accent-text)]"
              aria-hidden="true"
            />
            <span>Интервал переключения (минут)</span>
          </div>
          <div
            role="group"
            aria-label="Быстрый выбор интервала автосмены"
            className="mb-2 flex flex-wrap gap-1.5"
          >
            {ROTATION_INTERVAL_CHIPS.map((mins) => {
              const active = rotation.interval_minutes === mins;
              return (
                <button
                  key={mins}
                  type="button"
                  aria-pressed={active}
                  onClick={() => update({ interval_minutes: mins })}
                  className={`font-mono-num min-h-[28px] rounded-md border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                    active
                      ? "vc-pill-active"
                      : "border-[var(--vc-border)] bg-[var(--vc-panel)] text-[var(--vc-text-muted)] hover:border-[var(--vc-border-strong)] hover:text-white"
                  }`}
                >
                  {mins}м
                </button>
              );
            })}
          </div>
          <div className="flex items-center gap-2">
            <label
              htmlFor="rotation-custom-interval"
              className="text-xs text-[var(--vc-text-muted)]"
            >
              Свой интервал:
            </label>
            <input
              id="rotation-custom-interval"
              type="number"
              min={1}
              max={1440}
              value={rotation.interval_minutes}
              onChange={(e) =>
                update({
                  interval_minutes: Math.max(
                    1,
                    Math.min(1440, Math.floor(Number(e.target.value) || 1)),
                  ),
                })
              }
              className="font-mono-num vc-input w-20 rounded-md px-2.5 py-1 text-xs"
            />
            <span className="text-xs text-[var(--vc-text-muted)]">мин</span>
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-lg border border-[var(--vc-border)] bg-[var(--vc-input)] p-3">
          <div>
            <span
              id="rotation-order-label"
              className="mb-2 block text-xs font-medium text-[#D8DEE9]"
            >
              Порядок смены
            </span>
            <div
              role="radiogroup"
              aria-labelledby="rotation-order-label"
              className="grid grid-cols-2 gap-1.5"
            >
              <button
                type="button"
                role="radio"
                aria-checked={!rotation.shuffle}
                onClick={() => update({ shuffle: false })}
                className={`inline-flex min-h-[34px] items-center justify-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  !rotation.shuffle
                    ? "vc-pill-active font-semibold"
                    : "border-[var(--vc-border)] bg-[var(--vc-panel)] text-[var(--vc-text-muted)] hover:border-[var(--vc-border-strong)] hover:text-white"
                }`}
              >
                <ListOrdered className="h-3.5 w-3.5" aria-hidden="true" />
                <span>По порядку</span>
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={rotation.shuffle}
                onClick={() => update({ shuffle: true })}
                className={`inline-flex min-h-[34px] items-center justify-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  rotation.shuffle
                    ? "vc-pill-active font-semibold"
                    : "border-[var(--vc-border)] bg-[var(--vc-panel)] text-[var(--vc-text-muted)] hover:border-[var(--vc-border-strong)] hover:text-white"
                }`}
              >
                <Shuffle className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Случайно</span>
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={onTriggerNext}
            className="vc-btn-primary mt-3 inline-flex min-h-[34px] w-full items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer"
          >
            <SkipForward className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Переключить на следующий сейчас</span>
          </button>
        </div>
      </div>

      {/* Checklist Header + Quick Selection Helpers */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-xs font-semibold text-[var(--vc-text)]">
              Пресеты в ротации ({selectedCount} из {presets.length})
            </h3>
            {!isConnected && rotation.enabled ? (
              <p className="text-[11px] text-[#FDE09B]">
                Автосмена начнет тикать, как только вы включите статус в Discord.
              </p>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={selectFavorites}
              disabled={favoriteCount === 0}
              className="inline-flex min-h-[28px] items-center gap-1 rounded-md border border-[var(--vc-border)] bg-[var(--vc-input)] px-2.5 py-1 text-xs font-medium text-[#CFD6E4] transition-colors hover:border-[var(--vc-border-strong)] hover:text-white cursor-pointer disabled:opacity-45"
            >
              <Star className="h-3 w-3 text-[#F0B232]" aria-hidden="true" />
              <span>Избранные</span>
            </button>

            <button
              type="button"
              onClick={selectAiPack}
              className="inline-flex min-h-[28px] items-center gap-1 rounded-md border border-[var(--vc-border)] bg-[var(--vc-input)] px-2.5 py-1 text-xs font-medium text-[#CFD6E4] transition-colors hover:border-[var(--vc-border-strong)] hover:text-white cursor-pointer"
            >
              <Sparkles
                className="h-3 w-3 text-[var(--vc-accent-text)]"
                aria-hidden="true"
              />
              <span>ИИ-набор</span>
            </button>

            <button
              type="button"
              onClick={selectAll}
              className="inline-flex min-h-[28px] items-center rounded-md border border-[var(--vc-border)] bg-[var(--vc-input)] px-2.5 py-1 text-xs font-medium text-[var(--vc-text-muted)] transition-colors hover:border-[var(--vc-border-strong)] hover:text-white cursor-pointer"
            >
              Все
            </button>
          </div>
        </div>

        {rotation.enabled && selectedCount < 2 ? (
          <div
            role="status"
            className="rounded-lg border border-[#F0B232]/35 bg-[#F0B232]/10 px-3 py-2 text-xs text-[#FDE09B]"
          >
            Отметьте хотя бы 2 пресета — если список пуст или в нем 1 элемент, ротация будет использовать все доступные пресеты.
          </div>
        ) : null}

        <div
          role="group"
          aria-label="Список пресетов для автосмены"
          className="grid max-h-[300px] grid-cols-1 gap-2 overflow-y-auto pr-1 sm:grid-cols-2"
        >
          {presets.map((preset) => {
            const checked = selectedSet.has(preset.id);
            const isCurrent = preset.id === activePresetId;
            const thumb = resolvePreviewImageSrc(preset.activity.large_image);

            return (
              <button
                key={preset.id}
                type="button"
                role="checkbox"
                aria-checked={checked}
                onClick={() => togglePresetInRotation(preset.id)}
                className={`flex items-center gap-2.5 rounded-lg border p-2.5 text-left transition-colors cursor-pointer ${
                  checked
                    ? "border-[var(--vc-accent-border)] bg-[var(--vc-accent-soft)]"
                    : "border-[var(--vc-border)] bg-[var(--vc-input)] hover:border-[var(--vc-border-strong)]"
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors ${
                    checked
                      ? "border-[var(--vc-accent)] bg-[var(--vc-accent-btn)] text-[var(--vc-accent-on)]"
                      : "border-[var(--vc-border-strong)] bg-[var(--vc-panel)]"
                  }`}
                >
                  {checked ? <Check className="h-3 w-3 stroke-[2.5]" /> : null}
                </span>

                <div className="h-8 w-8 shrink-0 overflow-hidden rounded-md border border-[var(--vc-border)] bg-[var(--vc-card-ink)]">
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
                    <div className="flex h-full w-full items-center justify-center text-[11px] font-semibold text-[var(--vc-text-dim)]">
                      {preset.name.slice(0, 2)}
                    </div>
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="truncate text-xs font-semibold text-[var(--vc-text)]">
                      {preset.name}
                    </span>
                    {preset.favorite ? (
                      <Star
                        className="h-3 w-3 shrink-0 fill-[#F0B232] text-[#F0B232]"
                        aria-hidden="true"
                      />
                    ) : null}
                  </div>
                  <div className="flex items-center gap-1.5 text-[11px] text-[var(--vc-text-muted)]">
                    <span>{formatCategoryLabel(preset.category)}</span>
                    {isCurrent ? (
                      <span className="rounded bg-[#23A55A]/20 px-1.5 py-0.2 text-[10px] font-medium text-[#9DF0BE]">
                        Сейчас активен
                      </span>
                    ) : null}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
});
