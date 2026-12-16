import { useEffect } from "react";
import { CheckCircle2, Download, RefreshCw, RotateCw, X } from "lucide-react";
import { formatBytes } from "../constants";
import type { UpdateCheckResult, UpdateProgressEvent } from "../types";

interface UpdateModalProps {
  open: boolean;
  appVersion: string;
  updateInfo: UpdateCheckResult | null;
  checking: boolean;
  installing: boolean;
  progress: UpdateProgressEvent | null;
  error: string | null;
  onClose: () => void;
  onCheckNow: () => void;
  onInstallNow: () => void;
  onRestartNow: () => void;
}

export function UpdateModal({
  open,
  appVersion,
  updateInfo,
  checking,
  installing,
  progress,
  error,
  onClose,
  onCheckNow,
  onInstallNow,
  onRestartNow,
}: UpdateModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !installing) {
        onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, installing, onClose]);

  if (!open) return null;

  const isReadyToRestart = progress?.stage === "ready_to_restart";
  const hasUpdate = Boolean(updateInfo?.update_available);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="update-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-[2px]"
    >
      <div className="w-full max-w-lg rounded-2xl border border-[#2D3445] bg-[#181B22] p-5 shadow-2xl">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <h2
              id="update-modal-title"
              className="text-base font-semibold text-[#F2F4F8]"
            >
              Обновления VibeCord
            </h2>
            <p className="text-xs text-[#9AA2B2]">
              Текущая версия:{" "}
              <span className="font-mono-num text-[#E2E6F0]">
                v{appVersion}
              </span>
            </p>
          </div>
          <button
            type="button"
            disabled={installing}
            onClick={onClose}
            aria-label="Закрыть окно обновлений"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#2B3140] bg-[#13161D] text-[#9AA2B2] hover:text-white cursor-pointer disabled:opacity-40"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Status body */}
        <div className="space-y-3">
          {error && (
            <div
              role="alert"
              className="rounded-lg border border-[#ED4245]/40 bg-[#ED4245]/10 px-3 py-2.5 text-xs text-[#FFB5B7]"
            >
              {error}
            </div>
          )}

          {updateInfo && !hasUpdate && !isReadyToRestart && (
            <div className="flex items-center gap-2.5 rounded-xl border border-[#23A55A]/30 bg-[#23A55A]/10 px-3.5 py-3 text-xs text-[#B6F7D0]">
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                Установлена последняя доступная версия (v
                {updateInfo.latest_version}).
              </span>
            </div>
          )}

          {updateInfo && hasUpdate && (
            <div className="space-y-3 rounded-xl border border-[#5865F2]/35 bg-[#12151D] p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-sm font-semibold text-[#F2F4F8]">
                  {updateInfo.release_name}
                </div>
                <span className="font-mono-num rounded-full bg-[#5865F2]/20 px-2.5 py-0.5 text-xs font-medium text-[#C5CDFF]">
                  v{updateInfo.current_version} → v{updateInfo.latest_version}
                </span>
              </div>

              {updateInfo.release_notes.trim() && (
                <div className="max-h-36 overflow-y-auto whitespace-pre-wrap rounded-lg border border-[#232834] bg-[#0E1016] p-2.5 text-xs text-[#C7CFDF]">
                  {updateInfo.release_notes}
                </div>
              )}

              {updateInfo.asset_name && (
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#9AA2B2]">
                  <span className="font-mono-num">{updateInfo.asset_name}</span>
                  {updateInfo.asset_size ? (
                    <span className="font-mono-num">
                      {formatBytes(updateInfo.asset_size)}
                    </span>
                  ) : null}
                </div>
              )}

              {!updateInfo.can_self_update && updateInfo.self_update_hint && (
                <div className="rounded-lg border border-[#F0B232]/35 bg-[#F0B232]/10 px-3 py-2 text-xs text-[#FDE09B]">
                  {updateInfo.self_update_hint}
                </div>
              )}
            </div>
          )}

          {/* Live download & SHA-256 progress */}
          {progress && (
            <div className="space-y-2 rounded-xl border border-[#2B3140] bg-[#111318] p-3">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#E2E6F0]">{progress.message}</span>
                <span className="font-mono-num text-[#9AA2B2]">
                  {progress.percent}%
                </span>
              </div>
              <div
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={progress.percent}
                className="h-2 w-full overflow-hidden rounded-full bg-[#222733]"
              >
                <div
                  className={`h-full transition-all duration-150 ${
                    isReadyToRestart ? "bg-[#23A55A]" : "bg-[#5865F2]"
                  }`}
                  style={{ width: `${progress.percent}%` }}
                />
              </div>
              {progress.total_bytes ? (
                <div className="font-mono-num text-[11px] text-[#8C95A6]">
                  {formatBytes(progress.downloaded_bytes)} /{" "}
                  {formatBytes(progress.total_bytes)}
                </div>
              ) : null}
            </div>
          )}
        </div>

        {/* Action footer */}
        <div className="mt-5 flex flex-wrap items-center justify-end gap-2">
          <button
            type="button"
            disabled={checking || installing}
            onClick={onCheckNow}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[#2F3748] bg-[#1E222B] px-3.5 py-1.5 text-xs font-medium text-[#E2E6F0] hover:border-[#4A5570] cursor-pointer disabled:opacity-50"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${checking ? "animate-spin" : ""}`}
              aria-hidden="true"
            />
            <span>{checking ? "Проверка..." : "Проверить сейчас"}</span>
          </button>

          {isReadyToRestart ? (
            <button
              type="button"
              onClick={onRestartNow}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-[#23A55A] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#1E8E4C] cursor-pointer"
            >
              <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Перезапустить VibeCord</span>
            </button>
          ) : hasUpdate && updateInfo?.can_self_update ? (
            <button
              type="button"
              disabled={installing}
              onClick={onInstallNow}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-[#5865F2] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#4752C4] cursor-pointer disabled:opacity-50"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {installing
                  ? "Установка..."
                  : `Обновить до v${updateInfo.latest_version}`}
              </span>
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
