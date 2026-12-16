import { useEffect, useState } from "react";
import { openUrl } from "@tauri-apps/plugin-opener";
import { Play, RefreshCw, Square, User } from "lucide-react";
import {
  ACTIVITY_TYPES,
  resolveAppName,
  resolvePreviewImageSrc,
} from "../constants";
import type { ActivityConfig, RpcConnectionStatus } from "../types";

interface DiscordPreviewCardProps {
  activity: ActivityConfig;
  rpcStatus: RpcConnectionStatus;
  customAppName: string | null;
  onStartOrUpdate: (resetTimer: boolean) => void;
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

export function DiscordPreviewCard({
  activity,
  rpcStatus,
  customAppName,
  onStartOrUpdate,
  onStop,
}: DiscordPreviewCardProps) {
  const [nowSec, setNowSec] = useState(() => Math.floor(Date.now() / 1000));
  const [largeImgBroken, setLargeImgBroken] = useState(false);
  const [smallImgBroken, setSmallImgBroken] = useState(false);

  useEffect(() => {
    const id = window.setInterval(() => {
      setNowSec(Math.floor(Date.now() / 1000));
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    setLargeImgBroken(false);
  }, [activity.large_image]);

  useEffect(() => {
    setSmallImgBroken(false);
  }, [activity.small_image]);

  const isActive =
    rpcStatus.kind === "connected" ||
    rpcStatus.kind === "connecting" ||
    rpcStatus.kind === "reconnecting";

  const connectedUser = rpcStatus.kind === "connected" ? rpcStatus.user : null;
  const sessionStart =
    rpcStatus.kind === "connected" ? rpcStatus.since_unix : nowSec;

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

  const timerText = (() => {
    switch (activity.timestamp_mode) {
      case "elapsed":
        return `${formatDuration(nowSec - sessionStart)} прошло`;
      case "custom_backdate": {
        const elapsed =
          Math.max(1, activity.backdate_hours) * 3600 +
          Math.max(0, nowSec - sessionStart);
        return `${formatDuration(elapsed)} прошло`;
      }
      case "countdown": {
        const end = sessionStart + Math.max(1, activity.countdown_minutes) * 60;
        const left = Math.max(0, end - nowSec);
        return `Осталось ${formatDuration(left)}`;
      }
      case "none":
      default:
        return null;
    }
  })();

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

  return (
    <section
      aria-label="Предпросмотр карточки Discord"
      className="rounded-xl border border-[#252A34] bg-[#181B22] p-4"
    >
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-sm font-semibold text-[#F2F4F8]">
          Как это увидят в Discord
        </h2>
        <span className="text-[11px] text-[#8C95A6]">Предпросмотр в реальном времени</span>
      </div>

      {/* Member list mini preview */}
      <div className="mb-3 flex items-center gap-2.5 rounded-lg border border-[#222630] bg-[#12141A] px-3 py-2">
        <div className="relative h-8 w-8 shrink-0">
          {connectedUser?.avatar_url ? (
            <img
              src={connectedUser.avatar_url}
              alt={connectedUser.global_name ?? connectedUser.username}
              className="h-8 w-8 rounded-full object-cover"
            />
          ) : (
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#5865F2] text-white">
              <User className="h-4 w-4" aria-hidden="true" />
            </div>
          )}
          <span
            aria-hidden="true"
            className={`absolute -right-0.5 -bottom-0.5 h-3 w-3 rounded-full border-2 border-[#12141A] ${
              rpcStatus.kind === "connected" ? "bg-[#23A55A]" : "bg-[#80848E]"
            }`}
          />
        </div>
        <div className="min-w-0 flex-1">
          <div className="truncate text-[13px] font-medium text-[#F2F4F8]">
            {connectedUser?.global_name ??
              connectedUser?.username ??
              "Ваш профиль Discord"}
          </div>
          <div className="truncate text-[11px] text-[#9AA2B2]">
            {memberListSubtitle}
          </div>
        </div>
      </div>

      {/* Authentic Discord Profile Popover Activity Card */}
      <div className="rounded-xl border border-[#23262F] bg-[#0D0E12] p-3.5 shadow-inner">
        <div className="mb-2.5 flex items-center justify-between text-[11px] font-semibold text-[#B5BAC1]">
          <span>{activityMeta.prefix} {appName}</span>
          {rpcStatus.kind === "connected" && (
            <span className="font-mono-num text-[10px] text-[#23A55A]">LIVE</span>
          )}
        </div>

        <div className="flex items-start gap-3">
          {/* Large image + small badge */}
          <div className="relative h-[72px] w-[72px] shrink-0">
            {largePreviewSrc && !largeImgBroken ? (
              <img
                src={largePreviewSrc}
                alt={activity.large_text || "Изображение статуса"}
                title={activity.large_text || undefined}
                onError={() => setLargeImgBroken(true)}
                className="h-[72px] w-[72px] rounded-xl object-cover bg-[#1A1D24]"
              />
            ) : (
              <div className="flex h-[72px] w-[72px] flex-col items-center justify-center rounded-xl border border-[#252A34] bg-[#181B22] px-1 text-center text-[10px] text-[#7E8799]">
                {largeImgBroken ? "Ошибка URL" : "Нет фото"}
              </div>
            )}

            {smallPreviewSrc && !smallImgBroken && (
              <img
                src={smallPreviewSrc}
                alt={activity.small_text || "Мини-значок"}
                title={activity.small_text || undefined}
                onError={() => setSmallImgBroken(true)}
                className="absolute -right-1.5 -bottom-1.5 h-6 w-6 rounded-full border-[2.5px] border-[#0D0E12] bg-[#181B22] object-cover"
              />
            )}
          </div>

          {/* Text block */}
          <div className="min-w-0 flex-1 space-y-0.5">
            <div className="truncate text-[14px] font-semibold text-[#F2F3F5]">
              {activity.details.trim() || appName}
            </div>
            {activity.state.trim() && (
              <div className="line-clamp-2 text-[12px] leading-snug text-[#DBDEE1]">
                {activity.state.trim()}
              </div>
            )}
            {timerText && (
              <div className="font-mono-num pt-0.5 text-[11px] font-medium text-[#23A55A]">
                {timerText}
              </div>
            )}
          </div>
        </div>

        {largeImgBroken && (
          <p className="mt-2 rounded-md border border-[#F0B232]/30 bg-[#F0B232]/10 px-2.5 py-1.5 text-[11px] text-[#FDE09B]">
            Предпросмотр не смог загрузить эту ссылку. Убедитесь, что указана прямая ссылка на PNG, JPG, WebP или GIF.
          </p>
        )}

        {validButtons.length > 0 && (
          <div className="mt-3 space-y-1.5">
            {validButtons.map((btn, idx) => (
              <button
                key={`${btn.label}-${idx}`}
                type="button"
                onClick={() => {
                  void openUrl(btn.url.trim());
                }}
                className="flex min-h-[32px] w-full items-center justify-center rounded-md bg-[#2B2D31] px-3 py-1.5 text-xs font-medium text-[#F2F3F5] transition-colors hover:bg-[#383A40] cursor-pointer"
              >
                {btn.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Connection error / reconnect banner */}
      {rpcStatus.kind === "error" && (
        <div
          role="alert"
          className="mt-3 rounded-lg border border-[#ED4245]/40 bg-[#ED4245]/10 px-3 py-2 text-xs text-[#FFB5B7]"
        >
          {rpcStatus.message}
        </div>
      )}
      {rpcStatus.kind === "reconnecting" && (
        <div
          role="status"
          className="mt-3 rounded-lg border border-[#F0B232]/35 bg-[#F0B232]/10 px-3 py-2 text-xs text-[#FDE09B]"
        >
          {rpcStatus.last_error}. Автоматическая переподключка каждые 4 секунды.
        </div>
      )}

      {/* Primary Action Controls */}
      <div className="mt-4 flex items-center gap-2">
        {!isActive ? (
          <button
            type="button"
            onClick={() => onStartOrUpdate(true)}
            className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-2 rounded-lg bg-[#5865F2] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#4752C4] cursor-pointer"
          >
            <Play className="h-4 w-4 fill-current" aria-hidden="true" />
            <span>Включить статус в Discord</span>
          </button>
        ) : (
          <>
            <button
              type="button"
              onClick={() => onStartOrUpdate(false)}
              className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-2 rounded-lg bg-[#5865F2] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#4752C4] cursor-pointer"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              <span>Применить изменения</span>
            </button>
            <button
              type="button"
              onClick={onStop}
              aria-label="Выключить статус в Discord"
              className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border border-[#49292D] bg-[#28171A] px-3.5 py-2 text-sm font-medium text-[#FFB5B7] transition-colors hover:border-[#ED4245] hover:bg-[#3A1E22] hover:text-white cursor-pointer"
            >
              <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
              <span>Стоп</span>
            </button>
          </>
        )}
      </div>
    </section>
  );
}
