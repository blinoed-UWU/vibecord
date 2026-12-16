import type { AppSettings } from "../types";

interface SystemPanelProps {
  settings: AppSettings;
  autostartEnabled: boolean;
  autostartBusy: boolean;
  onUpdateSettings: (next: AppSettings) => void;
  onToggleAutostart: (enabled: boolean) => void;
}

interface ToggleRowProps {
  id: string;
  label: string;
  description: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (checked: boolean) => void;
}

function ToggleRow({
  id,
  label,
  description,
  checked,
  disabled,
  onChange,
}: ToggleRowProps) {
  return (
    <div className="flex items-start justify-between gap-3 py-2 first:pt-0 last:pb-0">
      <label htmlFor={id} className="min-w-0 flex-1 cursor-pointer">
        <div className="text-xs font-medium text-[#E8ECF4]">{label}</div>
        <div className="text-[11px] text-[#8C95A6]">{description}</div>
      </label>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={`relative mt-0.5 inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors cursor-pointer disabled:opacity-50 ${
          checked
            ? "border-[#5865F2] bg-[#5865F2]"
            : "border-[#323948] bg-[#111318]"
        }`}
      >
        <span
          aria-hidden="true"
          className={`inline-block h-4 w-4 rounded-full bg-white transition-transform ${
            checked ? "translate-x-5" : "translate-x-1"
          }`}
        />
      </button>
    </div>
  );
}

export function SystemPanel({
  settings,
  autostartEnabled,
  autostartBusy,
  onUpdateSettings,
  onToggleAutostart,
}: SystemPanelProps) {
  return (
    <section
      aria-label="Фоновый режим и система"
      className="rounded-xl border border-[#252A34] bg-[#181B22] p-4"
    >
      <h2 className="mb-3 text-sm font-semibold text-[#F2F4F8]">
        Фон и автообновления
      </h2>

      <div className="divide-y divide-[#232833]">
        <ToggleRow
          id="setting-close-tray"
          label="Оставлять в трее при закрытии"
          description="Крестик сворачивает окно в фон, статус остается в Discord"
          checked={settings.close_to_tray}
          onChange={(close_to_tray) =>
            onUpdateSettings({ ...settings, close_to_tray })
          }
        />

        <ToggleRow
          id="setting-autostart"
          label="Запускать вместе с системой"
          description="Автостарт при входе в ОС (сворачивается в трей)"
          checked={autostartEnabled}
          disabled={autostartBusy}
          onChange={onToggleAutostart}
        />

        <ToggleRow
          id="setting-autoconnect"
          label="Включать статус при запуске"
          description="Сразу подключаться к Discord с последним выбранным пресетом"
          checked={settings.auto_connect_on_launch}
          onChange={(auto_connect_on_launch) =>
            onUpdateSettings({ ...settings, auto_connect_on_launch })
          }
        />

        <ToggleRow
          id="setting-autoupdate"
          label="Автопроверка обновлений"
          description="Проверять новые релизы GitHub при старте и каждые 4 часа"
          checked={settings.auto_check_updates}
          onChange={(auto_check_updates) =>
            onUpdateSettings({ ...settings, auto_check_updates })
          }
        />
      </div>
    </section>
  );
}
