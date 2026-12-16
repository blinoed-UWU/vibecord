import { Copy, Plus, RotateCcw, Save, Trash2 } from "lucide-react";
import { resolvePreviewImageSrc } from "../constants";
import type { Preset } from "../types";

interface PresetStripProps {
  presets: Preset[];
  activePresetId: string;
  hasUnsavedChanges: boolean;
  onSelect: (presetId: string) => void;
  onCreateNew: () => void;
  onDuplicateActive: () => void;
  onSaveToActive: () => void;
  onDeleteActive: () => void;
  onResetBuiltin: () => void;
}

export function PresetStrip({
  presets,
  activePresetId,
  hasUnsavedChanges,
  onSelect,
  onCreateNew,
  onDuplicateActive,
  onSaveToActive,
  onDeleteActive,
  onResetBuiltin,
}: PresetStripProps) {
  const activePreset = presets.find((p) => p.id === activePresetId);

  return (
    <section
      aria-label="Пресеты статусов"
      className="rounded-xl border border-[#252A34] bg-[#181B22] p-4"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-[#F2F4F8]">
            Готовые и личные пресеты
          </h2>
          <p className="text-xs text-[#8C95A6]">
            Выберите пресет — если статус включен, он сразу обновится в Discord
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={onCreateNew}
            className="inline-flex min-h-[30px] items-center gap-1.5 rounded-lg border border-[#2F3748] bg-[#1E222B] px-2.5 py-1 text-xs font-medium text-[#E2E6F0] transition-colors hover:border-[#465169] hover:bg-[#252A36] cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Новый пресет</span>
          </button>

          <button
            type="button"
            onClick={onSaveToActive}
            disabled={!activePreset}
            className={`inline-flex min-h-[30px] items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer disabled:opacity-45 ${
              hasUnsavedChanges
                ? "border-[#5865F2] bg-[#5865F2]/20 text-[#CFD5FF] hover:bg-[#5865F2]/30"
                : "border-[#2F3748] bg-[#1E222B] text-[#B8C0D0] hover:border-[#465169]"
            }`}
          >
            <Save className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Сохранить</span>
          </button>

          <button
            type="button"
            onClick={onDuplicateActive}
            disabled={!activePreset}
            aria-label="Дублировать текущий пресет"
            title="Дублировать пресет"
            className="inline-flex min-h-[30px] min-w-[30px] items-center justify-center rounded-lg border border-[#2F3748] bg-[#1E222B] px-2 text-[#B8C0D0] transition-colors hover:border-[#465169] hover:text-white cursor-pointer disabled:opacity-45"
          >
            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
          </button>

          {activePreset?.builtin ? (
            <button
              type="button"
              onClick={onResetBuiltin}
              aria-label="Сбросить встроенный пресет к исходному"
              title="Сбросить встроенный пресет к исходному"
              className="inline-flex min-h-[30px] min-w-[30px] items-center justify-center rounded-lg border border-[#2F3748] bg-[#1E222B] px-2 text-[#B8C0D0] transition-colors hover:border-[#465169] hover:text-white cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onDeleteActive}
              disabled={!activePreset}
              aria-label="Удалить пользовательский пресет"
              title="Удалить пресет"
              className="inline-flex min-h-[30px] min-w-[30px] items-center justify-center rounded-lg border border-[#3E272B] bg-[#24181B] px-2 text-[#F39DA0] transition-colors hover:border-[#ED4245] hover:text-white cursor-pointer disabled:opacity-45"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      <div
        role="listbox"
        aria-label="Список пресетов"
        className="grid grid-cols-2 gap-2 sm:grid-cols-3"
      >
        {presets.map((preset) => {
          const isSelected = preset.id === activePresetId;
          const thumb = resolvePreviewImageSrc(preset.activity.large_image);
          return (
            <button
              key={preset.id}
              type="button"
              role="option"
              aria-selected={isSelected}
              onClick={() => onSelect(preset.id)}
              className={`group flex items-center gap-2.5 rounded-lg border p-2 text-left transition-colors cursor-pointer ${
                isSelected
                  ? "border-[#5865F2] bg-[#5865F2]/15 text-[#F2F4F8]"
                  : "border-[#252A34] bg-[#13161D] text-[#C5CCDA] hover:border-[#394154] hover:bg-[#1B1F29]"
              }`}
            >
              <div className="h-9 w-9 shrink-0 overflow-hidden rounded-md border border-[#2B3140] bg-[#0D0E12]">
                {thumb ? (
                  <img
                    src={thumb}
                    alt=""
                    aria-hidden="true"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-xs font-semibold text-[#6F788A]">
                    {preset.name.slice(0, 2)}
                  </div>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate text-xs font-semibold text-[#F2F4F8]">
                  {preset.name}
                </div>
                <div className="truncate text-[11px] text-[#8C95A6]">
                  {preset.activity.details || "Без заголовка"}
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
