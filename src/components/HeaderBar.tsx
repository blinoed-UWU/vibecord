import { memo } from "react";
import { openUrl } from "@tauri-apps/plugin-opener";
import {
  ArrowDownToLine,
  Download,
  Globe,
  Radio,
  RefreshCw,
} from "lucide-react";
import { OFFICIAL_WEBSITE_URL } from "../constants";
import { isTauriRuntime } from "../mockRuntime";
import type { RpcConnectionStatus, UpdateCheckResult } from "../types";

interface HeaderBarProps {
  appVersion: string;
  rpcStatus: RpcConnectionStatus;
  liveAutoApply: boolean;
  liveSyncing: boolean;
  updateInfo: UpdateCheckResult | null;
  checkingUpdate: boolean;
  onOpenUpdater: () => void;
  onHideToTray: () => void;
}

export const HeaderBar = memo(function HeaderBar({
  appVersion,
  rpcStatus,
  liveAutoApply,
  liveSyncing,
  updateInfo,
  checkingUpdate,
  onOpenUpdater,
  onHideToTray,
}: HeaderBarProps) {
  const statusDisplay = (() => {
    switch (rpcStatus.kind) {
      case "connected": {
        const displayName =
          rpcStatus.user?.global_name ??
          rpcStatus.user?.username ??
          "Discord";
        return {
          dot: "bg-[#23A55A]",
          text: `Подключено: ${displayName}`,
          tone: "border-[#23A55A]/35 bg-[#23A55A]/12 text-[#A7F3C5]",
        };
      }
      case "connecting":
        return {
          dot: "bg-[var(--vc-accent)] animate-pulse",
          text: "Подключение к Discord...",
          tone: "border-[var(--vc-accent-border)] bg-[var(--vc-accent-soft)] text-[var(--vc-accent-text)]",
        };
      case "reconnecting":
        return {
          dot: "bg-[#F0B232] animate-pulse",
          text: `Ожидание Discord (попытка ${rpcStatus.attempt})`,
          tone: "border-[#F0B232]/35 bg-[#F0B232]/10 text-[#FDE09B]",
        };
      case "error":
        return {
          dot: "bg-[#ED4245]",
          text: "Ошибка подключения",
          tone: "border-[#ED4245]/40 bg-[#ED4245]/10 text-[#FFB5B7]",
        };
      case "idle":
      default:
        return {
          dot: "bg-[#8A94A8]",
          text: "Статус выключен",
          tone: "border-[var(--vc-border)] bg-[var(--vc-panel)] text-[var(--vc-text-muted)]",
        };
    }
  })();

  const hasUpdate = Boolean(updateInfo?.update_available);

  const handleOpenOfficialSite = () => {
    if (isTauriRuntime()) {
      void openUrl(OFFICIAL_WEBSITE_URL);
    } else {
      window.open(OFFICIAL_WEBSITE_URL, "_blank", "noopener,noreferrer");
    }
  };

  return (
    <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--vc-border)] bg-[var(--vc-header)] px-5 py-2.5">
      <div className="flex items-center gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[var(--vc-border-strong)] bg-[var(--vc-panel-elevated)]">
          <img
            src="/presets/vibecode.png"
            alt=""
            aria-hidden="true"
            decoding="async"
            className="h-full w-full object-cover"
          />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-[15px] font-semibold tracking-tight text-[var(--vc-text)]">
              VibeCord
            </h1>
            <span className="font-mono-num rounded-md border border-[var(--vc-border)] bg-[var(--vc-panel-elevated)] px-1.5 py-0.5 text-[11px] text-[var(--vc-text-muted)]">
              v{appVersion}
            </span>
          </div>
          <p className="text-xs text-[var(--vc-text-muted)]">
            Студия статуса и обложек для Discord
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {liveAutoApply && rpcStatus.kind === "connected" ? (
          <div
            role="status"
            aria-live="polite"
            title="Изменения автоматически отправляются в Discord через 1,2 сек после ввода"
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--vc-accent-border)] bg-[var(--vc-accent-soft)] px-2.5 py-1 text-[11px] font-medium text-[var(--vc-accent-text)]"
          >
            <Radio
              className={`h-3 w-3 ${liveSyncing ? "animate-pulse" : ""}`}
              aria-hidden="true"
            />
            <span>{liveSyncing ? "Синхронизация..." : "Автосинхронизация"}</span>
          </div>
        ) : null}

        <div
          role="status"
          aria-live="polite"
          className={`flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium ${statusDisplay.tone}`}
        >
          <span
            className={`h-2 w-2 shrink-0 rounded-full ${statusDisplay.dot}`}
            aria-hidden="true"
          />
          <span className="max-w-[210px] truncate">{statusDisplay.text}</span>
        </div>

        <button
          type="button"
          onClick={handleOpenOfficialSite}
          aria-label="Открыть официальный сайт VibeCord"
          title="Официальный сайт: blinoed-uwu.github.io/vibecord"
          className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-[var(--vc-border)] bg-[var(--vc-panel-elevated)] px-2.5 py-1.5 text-xs font-medium text-[#CFD6E4] transition-colors hover:border-[var(--vc-border-strong)] hover:text-white cursor-pointer"
        >
          <Globe className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Сайт</span>
        </button>

        <button
          type="button"
          onClick={onOpenUpdater}
          className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
            hasUpdate
              ? "vc-btn-primary border-transparent font-semibold"
              : "border-[var(--vc-border)] bg-[var(--vc-panel-elevated)] text-[#D8DEE9] hover:border-[var(--vc-border-strong)] hover:text-white"
          }`}
        >
          {checkingUpdate ? (
            <RefreshCw className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          ) : (
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          <span>
            {hasUpdate
              ? `Обновление v${updateInfo?.latest_version}`
              : "Обновления"}
          </span>
        </button>

        <button
          type="button"
          onClick={onHideToTray}
          title="Свернуть окно в системный трей — статус продолжит работать в фоне"
          className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-[var(--vc-border)] bg-[var(--vc-panel-elevated)] px-3 py-1.5 text-xs font-medium text-[#D8DEE9] transition-colors hover:border-[var(--vc-border-strong)] hover:text-white cursor-pointer"
        >
          <ArrowDownToLine className="h-3.5 w-3.5" aria-hidden="true" />
          <span>В трей</span>
        </button>
      </div>
    </header>
  );
});
