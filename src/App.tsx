import { useCallback, useEffect, useMemo, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import {
  disable as disableAutostart,
  enable as enableAutostart,
  isEnabled as isAutostartEnabled,
} from "@tauri-apps/plugin-autostart";
import { ActivityEditor } from "./components/ActivityEditor";
import { DiscordPreviewCard } from "./components/DiscordPreviewCard";
import { HeaderBar } from "./components/HeaderBar";
import { PresetStrip } from "./components/PresetStrip";
import { SystemPanel } from "./components/SystemPanel";
import { UpdateModal } from "./components/UpdateModal";
import type {
  ActivityConfig,
  AppSettings,
  PersistedState,
  Preset,
  RpcConnectionStatus,
  UpdateCheckResult,
  UpdateProgressEvent,
} from "./types";

interface ToastMessage {
  id: number;
  text: string;
  tone: "ok" | "error";
}

export default function App() {
  const [persisted, setPersisted] = useState<PersistedState | null>(null);
  const [draft, setDraft] = useState<ActivityConfig | null>(null);
  const [appVersion, setAppVersion] = useState("1.0.0");
  const [rpcStatus, setRpcStatus] = useState<RpcConnectionStatus>({
    kind: "idle",
  });
  const [customAppName, setCustomAppName] = useState<string | null>(null);

  const [autostartEnabled, setAutostartEnabled] = useState(false);
  const [autostartBusy, setAutostartBusy] = useState(false);

  const [updateModalOpen, setUpdateModalOpen] = useState(false);
  const [updateInfo, setUpdateInfo] = useState<UpdateCheckResult | null>(null);
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const [installingUpdate, setInstallingUpdate] = useState(false);
  const [updateProgress, setUpdateProgress] =
    useState<UpdateProgressEvent | null>(null);
  const [updateError, setUpdateError] = useState<string | null>(null);

  const [newPresetModalOpen, setNewPresetModalOpen] = useState(false);
  const [newPresetName, setNewPresetName] = useState("");
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const notify = useCallback((text: string, tone: "ok" | "error" = "ok") => {
    const id = Date.now();
    setToast({ id, text, tone });
    window.setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 3400);
  }, []);

  const checkUpdatesNow = useCallback(async (silent = false) => {
    setCheckingUpdate(true);
    setUpdateError(null);
    try {
      const res = await invoke<UpdateCheckResult>("check_updates");
      setUpdateInfo(res);
      if (!silent) {
        notify(
          res.update_available
            ? `Доступна новая версия v${res.latest_version}`
            : `Установлена актуальная версия v${res.current_version}`,
          "ok",
        );
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setUpdateError(msg);
      if (!silent) {
        notify(`Ошибка проверки обновлений: ${msg}`, "error");
      }
    } finally {
      setCheckingUpdate(false);
    }
  }, [notify]);

  useEffect(() => {
    let mounted = true;

    async function init() {
      try {
        const [initialState, initialRpc, version] = await invoke<
          [PersistedState, RpcConnectionStatus, string]
        >("get_initial_state");
        if (!mounted) return;
        setPersisted(initialState);
        setDraft(initialState.current_activity);
        setRpcStatus(initialRpc);
        setAppVersion(version);
      } catch (err) {
        notify(`Ошибка загрузки настроек: ${String(err)}`, "error");
      }

      try {
        const enabled = await isAutostartEnabled();
        if (mounted) setAutostartEnabled(enabled);
      } catch {
        // Autostart plugin may be unavailable in restricted sandboxes
      }
    }

    void init();

    const unlistenPromises = [
      listen<RpcConnectionStatus>("rpc://status", (event) => {
        setRpcStatus(event.payload);
      }),
      listen<PersistedState>("app://state-changed", (event) => {
        setPersisted(event.payload);
        setDraft(event.payload.current_activity);
      }),
      listen<UpdateCheckResult>("updater://checked", (event) => {
        setUpdateInfo(event.payload);
      }),
      listen<UpdateProgressEvent>("updater://progress", (event) => {
        setUpdateProgress(event.payload);
      }),
      listen("app://open-updater", () => {
        setUpdateModalOpen(true);
        void checkUpdatesNow(true);
      }),
    ];

    return () => {
      mounted = false;
      for (const p of unlistenPromises) {
        void p.then((unlisten) => unlisten());
      }
    };
  }, [checkUpdatesNow, notify]);

  const activePreset = useMemo(() => {
    if (!persisted) return null;
    return (
      persisted.presets.find((p) => p.id === persisted.active_preset_id) ?? null
    );
  }, [persisted]);

  const hasUnsavedChanges = useMemo(() => {
    if (!activePreset || !draft) return false;
    return JSON.stringify(activePreset.activity) !== JSON.stringify(draft);
  }, [activePreset, draft]);

  const handleSelectPreset = async (presetId: string) => {
    try {
      const next = await invoke<PersistedState>("select_preset", {
        presetId,
        applyIfConnected: true,
      });
      setPersisted(next);
      setDraft(next.current_activity);
      setCustomAppName(null);
      if (rpcStatus.kind === "connected") {
        notify("Пресет применен в Discord", "ok");
      }
    } catch (err) {
      notify(String(err), "error");
    }
  };

  const handleStartOrUpdate = async (resetTimer: boolean) => {
    if (!draft) return;
    try {
      const next = await invoke<PersistedState>("apply_activity", {
        activity: draft,
        resetTimer,
      });
      setPersisted(next);
      notify(
        resetTimer ? "Подключение к Discord..." : "Статус обновлен в Discord",
        "ok",
      );
    } catch (err) {
      notify(String(err), "error");
    }
  };

  const handleStopRpc = async () => {
    try {
      await invoke("disconnect_rpc");
      notify("Статус в Discord выключен", "ok");
    } catch (err) {
      notify(String(err), "error");
    }
  };

  const handleSaveToActivePreset = async () => {
    if (!activePreset || !draft) return;
    try {
      const updated: Preset = {
        ...activePreset,
        activity: draft,
      };
      const next = await invoke<PersistedState>("save_preset", {
        preset: updated,
      });
      setPersisted(next);
      notify(`Пресет «${updated.name}» сохранен`, "ok");
    } catch (err) {
      notify(String(err), "error");
    }
  };

  const handleCreateCustomPreset = async () => {
    if (!draft) return;
    const cleanName = newPresetName.trim();
    if (!cleanName) {
      notify("Введите название пресета", "error");
      return;
    }
    try {
      const preset: Preset = {
        id: `custom_${Date.now()}`,
        name: cleanName,
        builtin: false,
        activity: draft,
      };
      const next = await invoke<PersistedState>("save_preset", { preset });
      setPersisted(next);
      setNewPresetName("");
      setNewPresetModalOpen(false);
      notify(`Создан пресет «${cleanName}»`, "ok");
    } catch (err) {
      notify(String(err), "error");
    }
  };

  const handleDuplicateActive = async () => {
    if (!activePreset || !draft) return;
    try {
      const preset: Preset = {
        id: `custom_${Date.now()}`,
        name: `${activePreset.name} (копия)`,
        builtin: false,
        activity: draft,
      };
      const next = await invoke<PersistedState>("save_preset", { preset });
      setPersisted(next);
      notify(`Создана копия «${preset.name}»`, "ok");
    } catch (err) {
      notify(String(err), "error");
    }
  };

  const handleDeleteActive = async () => {
    if (!activePreset || activePreset.builtin) return;
    try {
      const next = await invoke<PersistedState>("delete_preset", {
        presetId: activePreset.id,
      });
      setPersisted(next);
      setDraft(next.current_activity);
      notify(`Пресет «${activePreset.name}» удален`, "ok");
    } catch (err) {
      notify(String(err), "error");
    }
  };

  const handleResetBuiltin = async () => {
    if (!activePreset || !activePreset.builtin) return;
    try {
      const next = await invoke<PersistedState>("reset_builtin_preset", {
        presetId: activePreset.id,
      });
      setPersisted(next);
      setDraft(next.current_activity);
      notify(`Пресет «${activePreset.name}» сброшен к исходному`, "ok");
    } catch (err) {
      notify(String(err), "error");
    }
  };

  const handleUpdateSettings = async (settings: AppSettings) => {
    try {
      const next = await invoke<PersistedState>("update_settings", {
        settings,
      });
      setPersisted(next);
    } catch (err) {
      notify(String(err), "error");
    }
  };

  const handleToggleAutostart = async (enabled: boolean) => {
    setAutostartBusy(true);
    try {
      if (enabled) {
        await enableAutostart();
      } else {
        await disableAutostart();
      }
      setAutostartEnabled(enabled);
      notify(
        enabled
          ? "Автозапуск с системой включен"
          : "Автозапуск с системой выключен",
        "ok",
      );
    } catch (err) {
      notify(`Не удалось изменить автозапуск: ${String(err)}`, "error");
    } finally {
      setAutostartBusy(false);
    }
  };

  const handleInstallUpdate = async () => {
    setInstallingUpdate(true);
    setUpdateError(null);
    setUpdateProgress({
      stage: "downloading",
      downloaded_bytes: 0,
      total_bytes: updateInfo?.asset_size ?? null,
      percent: 0,
      message: "Подготовка загрузки...",
    });
    try {
      await invoke("install_update");
    } catch (err) {
      setUpdateError(err instanceof Error ? err.message : String(err));
      setUpdateProgress(null);
    } finally {
      setInstallingUpdate(false);
    }
  };

  const handleRestartAfterUpdate = async () => {
    await invoke("restart_after_update");
  };

  if (!persisted || !draft) {
    return (
      <div className="flex h-full items-center justify-center bg-[#111318] text-sm text-[#9AA2B2]">
        Загрузка VibeCord...
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col bg-[#111318] text-[#F2F4F8]">
      <HeaderBar
        appVersion={appVersion}
        rpcStatus={rpcStatus}
        updateInfo={updateInfo}
        checkingUpdate={checkingUpdate}
        onOpenUpdater={() => {
          setUpdateModalOpen(true);
          if (!updateInfo) {
            void checkUpdatesNow(true);
          }
        }}
        onHideToTray={() => {
          void invoke("hide_to_tray");
        }}
      />

      <main className="flex-1 overflow-y-auto px-5 py-4">
        <div className="mx-auto grid max-w-[1160px] grid-cols-1 gap-4 lg:grid-cols-[1.45fr_1fr]">
          {/* Left Studio Column */}
          <div className="space-y-4">
            <PresetStrip
              presets={persisted.presets}
              activePresetId={persisted.active_preset_id}
              hasUnsavedChanges={hasUnsavedChanges}
              onSelect={(id) => void handleSelectPreset(id)}
              onCreateNew={() => {
                setNewPresetName(draft.details.trim() || "Мой статус");
                setNewPresetModalOpen(true);
              }}
              onDuplicateActive={() => void handleDuplicateActive()}
              onSaveToActive={() => void handleSaveToActivePreset()}
              onDeleteActive={() => void handleDeleteActive()}
              onResetBuiltin={() => void handleResetBuiltin()}
            />

            <ActivityEditor
              activity={draft}
              onChange={(next) => {
                setDraft(next);
                void invoke("save_draft_activity", { activity: next });
              }}
              onAppNameResolved={setCustomAppName}
              onNotify={notify}
            />
          </div>

          {/* Right Live Preview + System Column */}
          <div className="space-y-4 lg:sticky lg:top-0 lg:self-start">
            <DiscordPreviewCard
              activity={draft}
              rpcStatus={rpcStatus}
              customAppName={customAppName}
              onStartOrUpdate={(reset) => void handleStartOrUpdate(reset)}
              onStop={() => void handleStopRpc()}
            />

            <SystemPanel
              settings={persisted.settings}
              autostartEnabled={autostartEnabled}
              autostartBusy={autostartBusy}
              onUpdateSettings={(s) => void handleUpdateSettings(s)}
              onToggleAutostart={(en) => void handleToggleAutostart(en)}
            />
          </div>
        </div>
      </main>

      {/* New Preset Modal */}
      {newPresetModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="new-preset-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-[2px]"
        >
          <div className="w-full max-w-sm rounded-2xl border border-[#2D3445] bg-[#181B22] p-5 shadow-2xl">
            <h2
              id="new-preset-title"
              className="mb-1 text-base font-semibold text-[#F2F4F8]"
            >
              Новый пресет
            </h2>
            <p className="mb-3 text-xs text-[#9AA2B2]">
              Сохранит текущие поля, картинку и таймер как отдельный пресет
            </p>
            <label
              htmlFor="new-preset-name"
              className="mb-1 block text-xs font-medium text-[#D8DEE9]"
            >
              Название пресета
            </label>
            <input
              id="new-preset-name"
              type="text"
              autoFocus
              maxLength={48}
              value={newPresetName}
              onChange={(e) => setNewPresetName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") void handleCreateCustomPreset();
                if (e.key === "Escape") setNewPresetModalOpen(false);
              }}
              placeholder="Например: Ночной рефакторинг"
              className="w-full rounded-lg border border-[#2B3140] bg-[#111318] px-3 py-2 text-sm text-[#F2F4F8] focus:border-[#5865F2] focus:outline-none"
            />
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setNewPresetModalOpen(false)}
                className="min-h-[34px] rounded-lg border border-[#2F3748] bg-[#1E222B] px-3.5 py-1.5 text-xs font-medium text-[#C9D0DF] hover:text-white cursor-pointer"
              >
                Отмена
              </button>
              <button
                type="button"
                onClick={() => void handleCreateCustomPreset()}
                className="min-h-[34px] rounded-lg bg-[#5865F2] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#4752C4] cursor-pointer"
              >
                Создать пресет
              </button>
            </div>
          </div>
        </div>
      )}

      {/* In-App Update Modal */}
      <UpdateModal
        open={updateModalOpen}
        appVersion={appVersion}
        updateInfo={updateInfo}
        checking={checkingUpdate}
        installing={installingUpdate}
        progress={updateProgress}
        error={updateError}
        onClose={() => setUpdateModalOpen(false)}
        onCheckNow={() => void checkUpdatesNow(false)}
        onInstallNow={() => void handleInstallUpdate()}
        onRestartNow={() => void handleRestartAfterUpdate()}
      />

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed right-5 bottom-5 z-50 rounded-lg border px-3.5 py-2 text-xs font-medium shadow-xl ${
            toast.tone === "error"
              ? "border-[#ED4245]/50 bg-[#2A1619] text-[#FFB5B7]"
              : "border-[#23A55A]/40 bg-[#14231B] text-[#B6F7D0]"
          }`}
        >
          {toast.text}
        </div>
      )}
    </div>
  );
}
