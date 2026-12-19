import { memo, useEffect, useRef, useState } from "react";
import { openUrl } from "@tauri-apps/plugin-opener";
import {
  Check,
  ClipboardCopy,
  ExternalLink,
  Globe,
  Palette,
  Plug,
  RefreshCw,
  Terminal,
  Trash2,
} from "lucide-react";
import {
  ACCENT_THEMES,
  GITHUB_REPO_URL,
  OFFICIAL_WEBSITE_URL,
  formatLogTime,
  normalizeAccentTheme,
} from "../constants";
import { isTauriRuntime } from "../mockRuntime";
import type {
  AccentTheme,
  AppSettings,
  RpcConnectionStatus,
  RpcLogEntry,
} from "../types";

interface SystemPanelProps {
  appVersion: string;
  settings: AppSettings;
  autostartEnabled: boolean;
  autostartBusy: boolean;
  rpcStatus: RpcConnectionStatus;
  logs: RpcLogEntry[];
  onUpdateSettings: (next: AppSettings) => void;
  onToggleAutostart: (enabled: boolean) => void;
  onReconnectRpc: () => void;
  onClearLogs: () => void;
  onNotify: (message: string, tone?: "ok" | "error") => void;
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
    <div className="flex items-start justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
      <label htmlFor={id} className="min-w-0 flex-1 cursor-pointer">
        <div className="text-xs font-medium text-[#EAEFF7]">{label}</div>
        <div className="text-[11px] text-[var(--vc-text-muted)]">
          {description}
        </div>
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
            ? "border-[var(--vc-accent)] bg-[var(--vc-accent-btn)]"
            : "border-[var(--vc-border-strong)] bg-[var(--vc-input)]"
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

function logLevelBadge(level: string): { label: string; tone: string } {
  switch (level) {
    case "ok":
      return {
        label: "Готово",
        tone: "border-[#23A55A]/40 bg-[#23A55A]/15 text-[#9DF0BE]",
      };
    case "warn":
      return {
        label: "Внимание",
        tone: "border-[#F0B232]/40 bg-[#F0B232]/15 text-[#FDE09B]",
      };
    case "error":
      return {
        label: "Ошибка",
        tone: "border-[#ED4245]/45 bg-[#ED4245]/15 text-[#FFB5B7]",
      };
    case "info":
    default:
      return {
        label: "Инфо",
        tone: "border-[var(--vc-border-strong)] bg-[var(--vc-panel-elevated)] text-[#C9D0DF]",
      };
  }
}

function formatRpcDiagnosticStatus(rpcStatus: RpcConnectionStatus): string {
  switch (rpcStatus.kind) {
    case "connected": {
      const userLabel = rpcStatus.user
        ? `${rpcStatus.user.username} (${rpcStatus.user.id})`
        : "неизвестен";
      return `connected | user=${userLabel} | app_id=${rpcStatus.client_id}`;
    }
    case "connecting":
      return "connecting";
    case "reconnecting":
      return `reconnecting | attempt=${rpcStatus.attempt} | last_error=${rpcStatus.last_error}`;
    case "error":
      return `error | ${rpcStatus.message}`;
    case "idle":
    default:
      return "idle";
  }
}

async function copyTextToClipboard(text: string): Promise<void> {
  if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
    await navigator.clipboard.writeText(text);
    return;
  }

  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.setAttribute("readonly", "true");
  textarea.style.position = "fixed";
  textarea.style.opacity = "0";
  document.body.appendChild(textarea);
  textarea.select();
  const ok = document.execCommand("copy");
  document.body.removeChild(textarea);
  if (!ok) {
    throw new Error("Буфер обмена недоступен в текущей среде");
  }
}

export const SystemPanel = memo(function SystemPanel({
  appVersion,
  settings,
  autostartEnabled,
  autostartBusy,
  rpcStatus,
  logs,
  onUpdateSettings,
  onToggleAutostart,
  onReconnectRpc,
  onClearLogs,
  onNotify,
}: SystemPanelProps) {
  const [copiedDiag, setCopiedDiag] = useState(false);
  const copyFeedbackTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyFeedbackTimerRef.current !== null) {
        window.clearTimeout(copyFeedbackTimerRef.current);
      }
    };
  }, []);

  const currentAccent = normalizeAccentTheme(settings.accent_theme);
  const socketPath =
    rpcStatus.kind === "connected" && rpcStatus.socket_path
      ? rpcStatus.socket_path
      : null;

  const handleSelectAccent = (theme: AccentTheme) => {
    onUpdateSettings({ ...settings, accent_theme: theme });
  };

  const handleCopyDiagnostics = async () => {
    const recentLogs = logs.slice(0, 25);
    const lines = [
      `VibeCord v${appVersion}`,
      `Среда: ${isTauriRuntime() ? "Tauri Desktop" : "Browser Preview"}`,
      `Платформа: ${typeof navigator !== "undefined" ? navigator.userAgent : "unknown"}`,
      `Статус RPC: ${formatRpcDiagnosticStatus(rpcStatus)}`,
      `Сокет IPC: ${socketPath ?? "Не подключен"}`,
      `Настройки: close_to_tray=${settings.close_to_tray}, start_minimized=${settings.start_minimized}, auto_connect=${settings.auto_connect_on_launch}, live_auto_apply=${settings.live_auto_apply}, auto_updates=${settings.auto_check_updates}, autostart=${autostartEnabled}, theme=${currentAccent}`,
      `Последние события IPC (${recentLogs.length}):`,
      ...(recentLogs.length > 0
        ? recentLogs.map(
            (entry) =>
              `[${formatLogTime(entry.timestamp_unix)}] [${entry.level.toUpperCase()}] ${entry.message}`,
          )
        : ["(журнал пуст)"]),
    ];

    try {
      await copyTextToClipboard(lines.join("\n"));
      setCopiedDiag(true);
      if (copyFeedbackTimerRef.current !== null) {
        window.clearTimeout(copyFeedbackTimerRef.current);
      }
      copyFeedbackTimerRef.current = window.setTimeout(() => {
        setCopiedDiag(false);
        copyFeedbackTimerRef.current = null;
      }, 2200);
      onNotify("Диагностика скопирована в буфер обмена", "ok");
    } catch (err) {
      onNotify(
        `Не удалось скопировать диагностику: ${err instanceof Error ? err.message : String(err)}`,
        "error",
      );
    }
  };

  const handleOpenExternal = (url: string) => {
    if (isTauriRuntime()) {
      void openUrl(url);
    } else {
      window.open(url, "_blank", "noopener,noreferrer");
    }
  };

  return (
    <div className="space-y-4">
      {/* System & Background Toggles */}
      <section
        aria-label="Фоновый режим и синхронизация"
        className="rounded-xl border border-[var(--vc-border)] bg-[var(--vc-panel)] p-4"
      >
        <h2 className="mb-3 text-sm font-semibold text-[var(--vc-text)]">
          Система и фоновый режим
        </h2>

        <div className="divide-y divide-[var(--vc-border)]">
          <ToggleRow
            id="setting-close-tray"
            label="Оставлять в трее при закрытии"
            description="Крестик сворачивает окно в фон — статус продолжает работать в Discord"
            checked={settings.close_to_tray}
            onChange={(close_to_tray) =>
              onUpdateSettings({ ...settings, close_to_tray })
            }
          />

          <ToggleRow
            id="setting-autostart"
            label="Запускать вместе с системой"
            description="Автоматический старт при входе в ОС"
            checked={autostartEnabled}
            disabled={autostartBusy}
            onChange={onToggleAutostart}
          />

          <ToggleRow
            id="setting-start-minimized"
            label="Запускать свернутым в трей"
            description="Открывать приложение тихо в фоне без показа главного окна"
            checked={settings.start_minimized}
            onChange={(start_minimized) =>
              onUpdateSettings({ ...settings, start_minimized })
            }
          />

          <ToggleRow
            id="setting-autoconnect"
            label="Включать статус при запуске"
            description="Сразу подключаться к Discord с последним активным пресетом"
            checked={settings.auto_connect_on_launch}
            onChange={(auto_connect_on_launch) =>
              onUpdateSettings({ ...settings, auto_connect_on_launch })
            }
          />

          <ToggleRow
            id="setting-live-auto-apply"
            label="Автосинхронизация при редактировании"
            description="Отправлять правки в Discord автоматически через 1,2 сек после ввода"
            checked={settings.live_auto_apply}
            onChange={(live_auto_apply) =>
              onUpdateSettings({ ...settings, live_auto_apply })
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

      {/* Accent Theme Picker */}
      <section
        aria-label="Акцентная тема оформления"
        className="rounded-xl border border-[var(--vc-border)] bg-[var(--vc-panel)] p-4"
      >
        <div className="mb-3 flex items-center gap-2">
          <Palette
            className="h-4 w-4 text-[var(--vc-accent-text)]"
            aria-hidden="true"
          />
          <h2 className="text-sm font-semibold text-[var(--vc-text)]">
            Акцент студии
          </h2>
        </div>

        <div
          role="radiogroup"
          aria-label="Выбор акцентной темы"
          className="grid grid-cols-2 gap-2 sm:grid-cols-4"
        >
          {ACCENT_THEMES.map((theme) => {
            const selected = currentAccent === theme.id;
            return (
              <button
                key={theme.id}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => handleSelectAccent(theme.id)}
                className={`flex items-start gap-2.5 rounded-lg border p-2.5 text-left transition-colors cursor-pointer ${
                  selected
                    ? "border-[var(--vc-accent)] bg-[var(--vc-accent-soft)]"
                    : "border-[var(--vc-border)] bg-[var(--vc-input)] hover:border-[var(--vc-border-strong)]"
                }`}
              >
                <span
                  aria-hidden="true"
                  className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-white/20"
                  style={{ backgroundColor: theme.swatch }}
                >
                  {selected ? (
                    <Check
                      className={`h-3 w-3 stroke-[3] ${
                        theme.id === "emerald" || theme.id === "ember"
                          ? "text-[#0B0D12]"
                          : "text-white"
                      }`}
                    />
                  ) : null}
                </span>
                <div className="min-w-0">
                  <div className="truncate text-xs font-semibold text-[var(--vc-text)]">
                    {theme.label}
                  </div>
                  <div className="line-clamp-1 text-[11px] text-[var(--vc-text-muted)]">
                    {theme.description}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Live Discord IPC Diagnostics & Event Log */}
      <section
        aria-label="Диагностика Discord IPC и журнал событий"
        className="rounded-xl border border-[var(--vc-border)] bg-[var(--vc-panel)] p-4"
      >
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Terminal
              className="h-4 w-4 text-[var(--vc-accent-text)]"
              aria-hidden="true"
            />
            <h2 className="text-sm font-semibold text-[var(--vc-text)]">
              Диагностика Discord IPC
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => void handleCopyDiagnostics()}
              className="inline-flex min-h-[30px] items-center gap-1.5 rounded-lg border border-[var(--vc-border-strong)] bg-[var(--vc-panel-elevated)] px-2.5 py-1 text-xs font-medium text-[#E4E8F2] transition-colors hover:border-[var(--vc-accent-border)] hover:text-white cursor-pointer"
            >
              {copiedDiag ? (
                <Check className="h-3.5 w-3.5 text-[#3BD27A]" aria-hidden="true" />
              ) : (
                <ClipboardCopy className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>
                {copiedDiag ? "Скопировано" : "Копировать диагностику"}
              </span>
            </button>

            <button
              type="button"
              onClick={onReconnectRpc}
              className="inline-flex min-h-[30px] items-center gap-1.5 rounded-lg border border-[var(--vc-border-strong)] bg-[var(--vc-panel-elevated)] px-2.5 py-1 text-xs font-medium text-[#E4E8F2] transition-colors hover:border-[var(--vc-accent-border)] hover:text-white cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Переподключиться</span>
            </button>

            <button
              type="button"
              disabled={logs.length === 0}
              onClick={onClearLogs}
              className="inline-flex min-h-[30px] items-center gap-1.5 rounded-lg border border-[var(--vc-border)] bg-[var(--vc-input)] px-2.5 py-1 text-xs font-medium text-[#CFD6E4] transition-colors hover:border-[var(--vc-border-strong)] hover:text-white cursor-pointer disabled:opacity-45"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Очистить журнал</span>
            </button>
          </div>
        </div>

        {/* Active IPC Socket Path */}
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--vc-border)] bg-[var(--vc-input)] px-3 py-2">
          <div className="flex items-center gap-2 text-xs text-[var(--vc-text-muted)]">
            <Plug className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Сокет IPC:</span>
          </div>
          <code className="font-mono-num break-all text-xs text-[#E4E8F2]">
            {socketPath ?? "Не подключен"}
          </code>
        </div>

        {/* Scrollable Event Log */}
        <div
          role="log"
          aria-live="polite"
          aria-label="События подключения Discord IPC"
          className="max-h-[220px] space-y-1.5 overflow-y-auto rounded-lg border border-[var(--vc-border)] bg-[var(--vc-card-ink)] p-2.5"
        >
          {logs.length === 0 ? (
            <p className="py-6 text-center text-xs text-[var(--vc-text-muted)]">
              Журнал очищен — новые события подключения Discord IPC появятся здесь
            </p>
          ) : (
            logs.map((entry, idx) => {
              const badge = logLevelBadge(entry.level);
              return (
                <div
                  key={`${entry.timestamp_unix}-${idx}`}
                  className="flex items-start gap-2 rounded-md border border-transparent px-1.5 py-1 text-xs hover:border-[var(--vc-border)] hover:bg-[#12151E]"
                >
                  <span className="font-mono-num shrink-0 pt-0.5 text-[11px] text-[var(--vc-text-dim)]">
                    {formatLogTime(entry.timestamp_unix)}
                  </span>
                  <span
                    className={`shrink-0 rounded border px-1.5 py-0.5 text-[10px] font-medium ${badge.tone}`}
                  >
                    {badge.label}
                  </span>
                  <span className="min-w-0 flex-1 break-words text-[#DCE2EE]">
                    {entry.message}
                  </span>
                </div>
              );
            })
          )}
        </div>

        {/* Subtle Official Website & GitHub Footer */}
        <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--vc-border)] pt-3 text-xs text-[var(--vc-text-muted)]">
          <span>VibeCord v{appVersion} — легкий клиент Discord Rich Presence</span>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleOpenExternal(OFFICIAL_WEBSITE_URL)}
              className="inline-flex min-h-[28px] items-center gap-1.5 rounded-md border border-[var(--vc-border)] bg-[var(--vc-input)] px-2.5 py-1 text-xs font-medium text-[#CFD6E4] transition-colors hover:border-[var(--vc-accent-border)] hover:text-white cursor-pointer"
            >
              <Globe className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Официальный сайт</span>
            </button>
            <button
              type="button"
              onClick={() => handleOpenExternal(GITHUB_REPO_URL)}
              className="inline-flex min-h-[28px] items-center gap-1.5 rounded-md border border-[var(--vc-border)] bg-[var(--vc-input)] px-2.5 py-1 text-xs font-medium text-[#CFD6E4] transition-colors hover:border-[var(--vc-border-strong)] hover:text-white cursor-pointer"
            >
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              <span>GitHub</span>
            </button>
          </div>
        </div>
      </section>
    </div>
  );
});
