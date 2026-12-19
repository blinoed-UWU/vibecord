import { memo, useEffect, useRef, useState } from "react";
import { openUrl } from "@tauri-apps/plugin-opener";
import {
  Play,
  RefreshCw,
  RotateCcw,
  Square,
  User,
} from "lucide-react";
import {
  ACTIVITY_TYPES,
  resolveAppName,
  resolvePreviewImageSrc,
} from "../constants";
import { isTauriRuntime } from "../mockRuntime";
import type {
  ActivityConfig,
  RpcConnectionStatus,
  TimestampMode,
} from "../types";

interface DiscordPreviewCardProps {
  activity: ActivityConfig;
  rpcStatus: RpcConnectionStatus;
  customAppName: string | null;
  liveAutoApply: boolean;
  liveSyncing: boolean;
  onStartOrUpdate: (resetTimer: boolean) => void;
  onResetTimer: () => void;
  onStop: () => void;
}

function formatDuration(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  const mm = String(mins).padStart(2, "0");
  const ss = String(secs).padStart(2, "0");
  if (hours > 0) {
    return `${String(hours).padStart(2, "0")}:${mm}:${ss}`;
  }
  return `${mm}:${ss}`;
}

interface LiveTimerBadgeProps {
  timestampMode: TimestampMode;
  backdateHours: number;
  countdownMinutes: number;
  sinceUnix: number | null;
  isConnected: boolean;
  onResetTimer: () => void;
}

/**
 * Tiny isolated 1Hz clock component so the 1-second timer tick ONLY updates
 * the monospace timer leaf text and NEVER re-renders images, avatar, or cards.
 */
const LiveTimerBadge = memo(function LiveTimerBadge({
  timestampMode,
  backdateHours,
  countdownMinutes,
  sinceUnix,
  isConnected,
  onResetTimer,
}: LiveTimerBadgeProps) {
  const previewStartRef = useRef<number>(Math.floor(Date.now() / 1000));
  const [nowSec, setNowSec] = useState<number>(() =>
    Math.floor(Date.now() / 1000),
  );

  useEffect(() => {
    if (timestampMode === "none") return;
    setNowSec(Math.floor(Date.now() / 1000));
    const id = window.setInterval(() => {
      setNowSec(Math.floor(Date.now() / 1000));
    }, 1000);
    return () => window.clearInterval(id);
  }, [timestampMode]);

  if (timestampMode === "none") {
    return null;
  }

  const sessionStart = sinceUnix ?? previewStartRef.current;

  let timerText: string;
  switch (timestampMode) {
    case "elapsed":
      timerText = `${formatDuration(nowSec - sessionStart)} прошло`;
      break;
    case "custom_backdate": {
      const elapsed =
        Math.max(1, backdateHours) * 3600 +
        Math.max(0, nowSec - sessionStart);
      timerText = `${formatDuration(elapsed)} прошло`;
      break;
    }
    case "countdown": {
      const end = sessionStart + Math.max(1, countdownMinutes) * 60;
      const left = Math.max(0, end - nowSec);
      timerText = `Осталось ${formatDuration(left)}`;
      break;
    }
  }

  return (
    <div className="flex items-center gap-1.5 pt-1">
      <div className="font-mono-num text-[11px] font-medium text-[#3BD27A]">
        {timerText}
      </div>
      {isConnected ? (
        <button
          type="button"
          onClick={onResetTimer}
          aria-label="Сбросить таймер активности"
          title="Сбросить таймер активности"
          className="inline-flex h-6 w-6 items-center justify-center rounded-md border border-transparent text-[var(--vc-text-muted)] transition-colors hover:border-[var(--vc-border-strong)] hover:bg-[var(--vc-panel-elevated)] hover:text-white cursor-pointer"
        >
          <RotateCcw className="h-3 w-3" aria-hidden="true" />
        </button>
      ) : null}
    </div>
  );
});

export const DiscordPreviewCard = memo(function DiscordPreviewCard({
  activity,
  rpcStatus,
  customAppName,
  liveAutoApply,
  liveSyncing,
  onStartOrUpdate,
  onResetTimer,
  onStop,
}: DiscordPreviewCardProps) {
  const [largeImgBroken, setLargeImgBroken] = useState(false);
  const [smallImgBroken, setSmallImgBroken] = useState(false);

  useEffect(() => {
    setLargeImgBroken(false);
  }, [activity.large_image]);

  useEffect(() => {
    setSmallImgBroken(false);
  }, [activity.small_image]);

  const isConnected = rpcStatus.kind === "connected";
  const isActive =
    isConnected ||
    rpcStatus.kind === "connecting" ||
    rpcStatus.kind === "reconnecting";

  const connectedUser = isConnected ? rpcStatus.user : null;
  const sinceUnix = isConnected ? rpcStatus.since_unix : null;

  const activityMeta =
    ACTIVITY_TYPES.find((t) => t.value === activity.activity_type) ??
    ACTIVITY_TYPES[0];
  const appName = resolveAppName(activity.client_id, customAppName);

  const memberListSubtitle = (() => {
    if (activity.status_display_type === 2 && activity.details.trim()) {
      return `${activityMeta.prefix} ${activity.details.trim()}`;
    }
    if (activity.status_display_type === 1 && activity.state.trim()) {
      return `${activityMeta.prefix} ${activity.state.trim()}`;
    }
    return `${activityMeta.prefix} ${appName}`;
  })();

  const hasParty = activity.party_size > 0 && activity.party_max > 0;
  const effectivePartyMax = hasParty
    ? Math.max(activity.party_max, activity.party_size)
    : 0;
  const partyText = hasParty
    ? `(${activity.party_size} из ${effectivePartyMax})`
    : null;

  const largePreviewSrc = resolvePreviewImageSrc(activity.large_image);
  const smallPreviewSrc = resolvePreviewImageSrc(activity.small_image);
  const validButtons = activity.buttons
    .filter(
      (b) =>
        b.label.trim().length > 0 &&
        (b.url.trim().startsWith("https://") ||
          b.url.trim().startsWith("http://")),
    )
    .slice(0, 2);

  const displayName =
    connectedUser?.global_name ??
    connectedUser?.username ??
    "Ваш профиль Discord";
  const handle = connectedUser?.username
    ? `@${connectedUser.username}`
    : "@vibecord";

  const handleOpenPreviewButton = (url: string) => {
    const clean = url.trim();
    if (isTauriRuntime()) {
      void openUrl(clean);
    } else {
      window.open(clean, "_blank", "noopener,noreferrer");
    }
  };

  return (
    <section
      aria-label="Предпросмотр профиля Discord"
      className="overflow-hidden rounded-xl border border-[var(--vc-border)] bg-[var(--vc-panel)]"
    >
      {/* Discord-Authentic Profile Preview Surface */}
      <div className="border-b border-[var(--vc-border)] bg-[var(--vc-card-ink)]">
        {/* Accent-tinted Banner */}
        <div className="vc-discord-banner relative h-14 w-full border-b border-white/5 px-4 pt-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#E4E8F4]/90">
              Профиль Discord
            </span>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-medium ${
                isConnected
                  ? "border-[#23A55A]/45 bg-[#0B1710]/80 text-[#9DF0BE]"
                  : "border-white/15 bg-black/45 text-[#CBD3E3]"
              }`}
            >
              <span
                aria-hidden="true"
                className={`h-1.5 w-1.5 rounded-full ${
                  isConnected ? "bg-[#23A55A]" : "bg-[#8A94A8]"
                }`}
              />
              <span>{isConnected ? "В эфире" : "Предпросмотр"}</span>
            </span>
          </div>
        </div>

        {/* Avatar + Identity */}
        <div className="px-4 pb-4">
          <div className="-mt-7 mb-3 flex items-end justify-between gap-3">
            <div className="flex items-end gap-3">
              <div className="relative h-14 w-14 shrink-0 rounded-full border-4 border-[var(--vc-card-ink)] bg-[#1A1D24]">
                {connectedUser?.avatar_url ? (
                  <img
                    src={connectedUser.avatar_url}
                    alt={displayName}
                    decoding="async"
                    className="h-full w-full rounded-full object-cover"
                  />
                ) : (
                  <div className="vc-btn-primary flex h-full w-full items-center justify-center rounded-full">
                    <User className="h-6 w-6" aria-hidden="true" />
                  </div>
                )}
                <span
                  aria-hidden="true"
                  className={`absolute -right-0.5 -bottom-0.5 h-4 w-4 rounded-full border-[3px] border-[var(--vc-card-ink)] ${
                    isConnected ? "bg-[#23A55A]" : "bg-[#80848E]"
                  }`}
                />
              </div>
              <div className="min-w-0 pb-0.5">
                <div className="truncate text-sm font-semibold text-[#F2F3F5]">
                  {displayName}
                </div>
                <div className="truncate text-xs text-[var(--vc-text-muted)]">
                  {handle}
                </div>
              </div>
            </div>
          </div>

          {/* Compact Member-List Row Preview */}
          <div className="mb-3 flex items-center gap-2.5 rounded-lg border border-[#1E222D] bg-[#12151C] px-2.5 py-2">
            <div className="relative h-7 w-7 shrink-0">
              {connectedUser?.avatar_url ? (
                <img
                  src={connectedUser.avatar_url}
                  alt=""
                  aria-hidden="true"
                  decoding="async"
                  className="h-7 w-7 rounded-full object-cover"
                />
              ) : (
                <div className="vc-btn-primary flex h-7 w-7 items-center justify-center rounded-full">
                  <User className="h-3.5 w-3.5" aria-hidden="true" />
                </div>
              )}
              <span
                aria-hidden="true"
                className={`absolute -right-0.5 -bottom-0.5 h-2.5 w-2.5 rounded-full border-2 border-[#12151C] ${
                  isConnected ? "bg-[#23A55A]" : "bg-[#80848E]"
                }`}
              />
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-xs font-medium text-[#E8ECF4]">
                {displayName}
              </div>
              <div className="truncate text-[11px] text-[var(--vc-text-muted)]">
                {memberListSubtitle}
              </div>
            </div>
          </div>

          {/* Main Rich Presence Activity Card */}
          <div className="rounded-xl border border-[#222632] bg-[#14161E] p-3.5">
            <div className="mb-2.5 flex items-center justify-between gap-2 text-xs font-semibold text-[#C5CBD6]">
              <span className="truncate">
                {activityMeta.prefix} {appName}
              </span>
              {liveAutoApply && isConnected ? (
                <span className="shrink-0 text-[11px] font-medium text-[var(--vc-accent-text)]">
                  {liveSyncing ? "Синхронизация..." : "Автосинхронизация"}
                </span>
              ) : null}
            </div>

            <div className="flex items-start gap-3">
              {/* Large artwork + small corner badge */}
              <div className="relative h-[76px] w-[76px] shrink-0">
                {largePreviewSrc && !largeImgBroken ? (
                  <img
                    src={largePreviewSrc}
                    alt={activity.large_text || "Обложка статуса"}
                    title={activity.large_text || undefined}
                    decoding="async"
                    onError={() => setLargeImgBroken(true)}
                    className="h-[76px] w-[76px] rounded-xl bg-[#1A1D24] object-cover"
                  />
                ) : (
                  <div className="flex h-[76px] w-[76px] flex-col items-center justify-center rounded-xl border border-[var(--vc-border)] bg-[#181B22] px-1 text-center text-[11px] text-[var(--vc-text-muted)]">
                    {largeImgBroken ? "Ошибка URL" : "Нет фото"}
                  </div>
                )}

                {smallPreviewSrc && !smallImgBroken ? (
                  <img
                    src={smallPreviewSrc}
                    alt={activity.small_text || "Мини-значок"}
                    title={activity.small_text || undefined}
                    decoding="async"
                    onError={() => setSmallImgBroken(true)}
                    className="absolute -right-1.5 -bottom-1.5 h-7 w-7 rounded-full border-[2.5px] border-[#14161E] bg-[#181B22] object-cover"
                  />
                ) : null}
              </div>

              {/* Activity details, state + party, isolated 1Hz timer + quick reset */}
              <div className="min-w-0 flex-1 space-y-0.5">
                <div className="truncate text-[14px] font-semibold text-[#F2F3F5]">
                  {activity.details.trim() || appName}
                </div>

                {activity.state.trim() || partyText ? (
                  <div className="line-clamp-2 text-[12px] leading-snug text-[#DBDEE1]">
                    {activity.state.trim()}
                    {partyText ? (
                      <span className="font-mono-num ml-1 text-[#A7B0C2]">
                        {partyText}
                      </span>
                    ) : null}
                  </div>
                ) : null}

                <LiveTimerBadge
                  timestampMode={activity.timestamp_mode}
                  backdateHours={activity.backdate_hours}
                  countdownMinutes={activity.countdown_minutes}
                  sinceUnix={sinceUnix}
                  isConnected={isConnected}
                  onResetTimer={onResetTimer}
                />
              </div>
            </div>

            {largeImgBroken ? (
              <p className="mt-2.5 rounded-lg border border-[#F0B232]/35 bg-[#F0B232]/10 px-2.5 py-1.5 text-[11px] text-[#FDE09B]">
                Предпросмотр не смог загрузить эту ссылку. Убедитесь, что указана прямая ссылка на PNG, JPG, WebP или GIF.
              </p>
            ) : null}

            {validButtons.length > 0 ? (
              <div className="mt-3 space-y-1.5">
                {validButtons.map((btn, idx) => (
                  <button
                    key={`${btn.label}-${idx}`}
                    type="button"
                    onClick={() => handleOpenPreviewButton(btn.url)}
                    className="flex min-h-[32px] w-full items-center justify-center rounded-md bg-[#2B2D31] px-3 py-1.5 text-xs font-medium text-[#F2F3F5] transition-colors hover:bg-[#383A40] cursor-pointer"
                  >
                    {btn.label}
                  </button>
                ))}
              </div>
            ) : null}
          </div>
        </div>
      </div>

      {/* Controls & Feedback Footer */}
      <div className="p-4">
        {rpcStatus.kind === "error" ? (
          <div
            role="alert"
            className="mb-3 rounded-lg border border-[#ED4245]/45 bg-[#ED4245]/10 px-3 py-2 text-xs text-[#FFB5B7]"
          >
            {rpcStatus.message}
          </div>
        ) : null}

        {rpcStatus.kind === "reconnecting" ? (
          <div
            role="status"
            aria-live="polite"
            className="mb-3 rounded-lg border border-[#F0B232]/35 bg-[#F0B232]/10 px-3 py-2 text-xs text-[#FDE09B]"
          >
            {rpcStatus.last_error}. Повторное подключение каждые 4 секунды.
          </div>
        ) : null}

        <div className="flex items-center gap-2">
          {!isActive ? (
            <button
              type="button"
              onClick={() => onStartOrUpdate(true)}
              className="vc-btn-primary inline-flex min-h-[40px] flex-1 items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors cursor-pointer"
            >
              <Play className="h-4 w-4 fill-current" aria-hidden="true" />
              <span>Включить статус</span>
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={() => onStartOrUpdate(false)}
                className="vc-btn-primary inline-flex min-h-[40px] flex-1 items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors cursor-pointer"
              >
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                <span>Применить изменения</span>
              </button>
              <button
                type="button"
                onClick={onStop}
                aria-label="Выключить статус в Discord"
                className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border border-[#49292D] bg-[#241619] px-3.5 py-2 text-sm font-medium text-[#FFB5B7] transition-colors hover:border-[#ED4245] hover:bg-[#3A1E22] hover:text-white cursor-pointer"
              >
                <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                <span>Стоп</span>
              </button>
            </>
          )}
        </div>

        {/* Compact keyboard shortcut legend */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--vc-text-muted)]">
          <div className="flex items-center gap-1.5">
            <kbd className="font-mono-num rounded border border-[var(--vc-border-strong)] bg-[var(--vc-input)] px-1.5 py-0.5 text-[10px] text-[#D8DEE9]">
              Ctrl+Enter
            </kbd>
            <span>применить</span>
          </div>
          <div className="flex items-center gap-1.5">
            <kbd className="font-mono-num rounded border border-[var(--vc-border-strong)] bg-[var(--vc-input)] px-1.5 py-0.5 text-[10px] text-[#D8DEE9]">
              Ctrl+S
            </kbd>
            <span>сохранить пресет</span>
          </div>
        </div>
      </div>
    </section>
  );
});
