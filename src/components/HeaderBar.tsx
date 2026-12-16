import { ArrowDownToLine, Download, RefreshCw } from "lucide-react";
import type { RpcConnectionStatus, UpdateCheckResult } from "../types";

interface HeaderBarProps {
  appVersion: string;
  rpcStatus: RpcConnectionStatus;
  updateInfo: UpdateCheckResult | null;
  checkingUpdate: boolean;
  onOpenUpdater: () => void;
  onHideToTray: () => void;
}

export function HeaderBar({
  appVersion,
  rpcStatus,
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
          tone: "border-[#23A55A]/30 bg-[#23A55A]/10 text-[#A7F3C5]",
        };
      }
      case "connecting":
        return {
          dot: "bg-[#5865F2] animate-pulse",
          text: "Подключение к Discord...",
          tone: "border-[#5865F2]/35 bg-[#5865F2]/15 text-[#C9CFFF]",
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
          dot: "bg-[#6F788A]",
          text: "Статус выключен",
          tone: "border-[#252A34] bg-[#181B22] text-[#9AA2B2]",
        };
    }
  })();

  const hasUpdate = Boolean(updateInfo?.update_available);

  return (
    <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[#252A34] bg-[#14171E] px-5 py-3">
      <div className="flex items-center gap-3">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#313A54] bg-[#191E2D] shadow-sm">
          <img
            src="/presets/vibecode.png"
            alt=""
            aria-hidden="true"
            className="h-7 w-7 rounded-md object-cover"
          />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-[15px] font-semibold tracking-tight text-[#F2F4F8]">
              VibeCord
            </h1>
            <span className="font-mono-num rounded bg-[#1E222B] px-1.5 py-0.5 text-[11px] text-[#9AA2B2]">
              v{appVersion}
            </span>
          </div>
          <p className="text-xs text-[#8C95A6]">
            Статус и картинки для Discord
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <div
          role="status"
          aria-live="polite"
          className={`flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium ${statusDisplay.tone}`}
        >
          <span
            className={`h-2 w-2 shrink-0 rounded-full ${statusDisplay.dot}`}
            aria-hidden="true"
          />
          <span className="max-w-[220px] truncate">{statusDisplay.text}</span>
        </div>

        <button
          type="button"
          onClick={onOpenUpdater}
          className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
            hasUpdate
              ? "border-[#5865F2] bg-[#5865F2] text-white hover:bg-[#4752C4]"
              : "border-[#2B3140] bg-[#1A1E27] text-[#C9D0DF] hover:border-[#3D465A] hover:bg-[#222733]"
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
          className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-[#2B3140] bg-[#1A1E27] px-3 py-1.5 text-xs font-medium text-[#C9D0DF] transition-colors hover:border-[#3D465A] hover:bg-[#222733] cursor-pointer"
        >
          <ArrowDownToLine className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Свернуть в фон</span>
        </button>
      </div>
    </header>
  );
}
