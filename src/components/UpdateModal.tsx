import { useEffect, useRef } from "react";
import {
  CheckCircle2,
  Download,
  RefreshCw,
  RotateCw,
  ShieldCheck,
  X,
} from "lucide-react";
import { formatBytes, trapDialogTabKey } from "../constants";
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
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const dialogCardRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const prevFocused = document.activeElement as HTMLElement | null;
    closeBtnRef.current?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !installing) {
        onClose();
        return;
      }
      trapDialogTabKey(e, dialogCardRef.current);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      prevFocused?.focus?.();
    };
  }, [open, installing, onClose]);

  if (!open) return null;

  const isReadyToRestart = progress?.stage === "ready_to_restart";
  const isVerifying = progress?.stage === "verifying";
  const hasUpdate = Boolean(updateInfo?.update_available);
  const hasChecksum = Boolean(updateInfo?.checksums_url);

  const shaStatusText = (() => {
    if (isReadyToRestart) return "Контрольная сумма SHA-256 подтверждена";
    if (isVerifying) return "Проверка контрольной суммы SHA-256...";
    if (hasChecksum) return "Загрузка защищена проверкой SHA-256";
    return null;
  })();

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="update-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !installing) {
          onClose();
        }
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-[2px]"
    >
      <div
        ref={dialogCardRef}
        className="w-full max-w-lg rounded-2xl border border-[var(--vc-border-strong)] bg-[var(--vc-panel)] p-5 shadow-2xl"
      >
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <h2
              id="update-modal-title"
              className="text-base font-semibold text-[var(--vc-text)]"
            >
              Обновления VibeCord
            </h2>
            <p className="text-xs text-[var(--vc-text-muted)]">
              Текущая версия:{" "}
              <span className="font-mono-num text-[#E4E8F2]">
                v{appVersion}
              </span>
            </p>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            disabled={installing}
            onClick={onClose}
            aria-label="Закрыть окно обновлений"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--vc-border)] bg-[var(--vc-input)] text-[var(--vc-text-muted)] hover:border-[var(--vc-border-strong)] hover:text-white cursor-pointer disabled:opacity-40"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Status body */}
        <div className="space-y-3">
          {error && (
            <div
              role="alert"
              className="rounded-lg border border-[#ED4245]/45 bg-[#ED4245]/10 px-3 py-2.5 text-xs text-[#FFB5B7]"
            >
              {error}
            </div>
          )}

          {updateInfo && !hasUpdate && !isReadyToRestart && (
            <div className="flex items-center gap-2.5 rounded-xl border border-[#23A55A]/35 bg-[#23A55A]/12 px-3.5 py-3 text-xs text-[#B6F7D0]">
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                Установлена актуальная версия (v{updateInfo.latest_version}).
              </span>
            </div>
          )}

          {updateInfo && hasUpdate && (
            <div className="space-y-3 rounded-xl border border-[var(--vc-accent-border)] bg-[var(--vc-input)] p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-sm font-semibold text-[var(--vc-text)]">
                  {updateInfo.release_name}
                </div>
                <span className="font-mono-num vc-pill-active rounded-full border px-2.5 py-0.5 text-xs font-medium">
                  v{updateInfo.current_version} до v{updateInfo.latest_version}
                </span>
              </div>

              {updateInfo.release_notes.trim() && (
                <div className="max-h-40 overflow-y-auto whitespace-pre-wrap rounded-lg border border-[var(--vc-border)] bg-[var(--vc-card-ink)] p-3 text-xs leading-relaxed text-[#CFD6E4]">
                  {updateInfo.release_notes}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--vc-text-muted)]">
                {updateInfo.asset_name && (
                  <span className="font-mono-num">{updateInfo.asset_name}</span>
                )}
                {updateInfo.asset_size ? (
                  <span className="font-mono-num">
                    {formatBytes(updateInfo.asset_size)}
                  </span>
                ) : null}
              </div>

              {shaStatusText && (
                <div
                  className={`flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-[11px] font-medium ${
                    isReadyToRestart
                      ? "border-[#23A55A]/40 bg-[#23A55A]/12 text-[#9DF0BE]"
                      : "border-[var(--vc-border)] bg-[var(--vc-panel)] text-[#CFD6E4]"
                  }`}
                >
                  <ShieldCheck
                    className={`h-3.5 w-3.5 shrink-0 ${
                      isReadyToRestart
                        ? "text-[#3BD27A]"
                        : "text-[var(--vc-accent-text)]"
                    }`}
                    aria-hidden="true"
                  />
                  <span>{shaStatusText}</span>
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
            <div className="space-y-2 rounded-xl border border-[var(--vc-border-strong)] bg-[var(--vc-input)] p-3">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="text-[#E4E8F2]">{progress.message}</span>
                <span className="font-mono-num text-[var(--vc-text-muted)]">
                  {progress.percent}%
                </span>
              </div>
              <div
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={progress.percent}
                aria-label="Прогресс установки обновления"
                className="h-2 w-full overflow-hidden rounded-full bg-[var(--vc-panel-elevated)]"
              >
                <div
                  className="h-full transition-all duration-150"
                  style={{
                    width: `${progress.percent}%`,
                    backgroundColor: isReadyToRestart
                      ? "#23A55A"
                      : "var(--vc-accent)",
                  }}
                />
              </div>
              {progress.total_bytes ? (
                <div className="font-mono-num text-[11px] text-[var(--vc-text-muted)]">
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
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[var(--vc-border-strong)] bg-[var(--vc-panel-elevated)] px-3.5 py-1.5 text-xs font-medium text-[#E4E8F2] hover:border-[var(--vc-accent-border)] hover:text-white cursor-pointer disabled:opacity-50"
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
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-[#23A55A] px-4 py-1.5 text-xs font-semibold text-[#06140B] hover:bg-[#1E9450] cursor-pointer"
            >
              <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Перезапустить VibeCord</span>
            </button>
          ) : hasUpdate && updateInfo?.can_self_update ? (
            <button
              type="button"
              disabled={installing}
              onClick={onInstallNow}
              className="vc-btn-primary inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-4 py-1.5 text-xs font-semibold cursor-pointer disabled:opacity-50"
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
