import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import {
  open as openFileDialog,
  save as saveFileDialog,
} from "@tauri-apps/plugin-dialog";
import {
  disable as disableAutostart,
  enable as enableAutostart,
  isEnabled as isAutostartEnabled,
} from "@tauri-apps/plugin-autostart";
import { RefreshCw, Sliders, Terminal } from "lucide-react";
import { ActivityEditor } from "./components/ActivityEditor";
import { DiscordPreviewCard } from "./components/DiscordPreviewCard";
import { HeaderBar } from "./components/HeaderBar";
import { PresetStrip } from "./components/PresetStrip";
import { RotationPanel } from "./components/RotationPanel";
import { SystemPanel } from "./components/SystemPanel";
import { UpdateModal } from "./components/UpdateModal";
import { normalizeAccentTheme } from "./constants";
import { createMockInitialData, isTauriRuntime } from "./mockRuntime";
import type {
  ActivityConfig,
  AppSettings,
  PersistedState,
  Preset,
  RotationConfig,
  RpcConnectionStatus,
  RpcLogEntry,
  UpdateCheckResult,
  UpdateProgressEvent,
} from "./types";

type StudioTab = "studio" | "rotation" | "system";

interface ToastMessage {
  id: number;
  text: string;
  tone: "ok" | "error";
}

function normalizeActivity(a: ActivityConfig): ActivityConfig {
  return {
    ...a,
    party_size: a.party_size ?? 0,
    party_max: a.party_max ?? 0,
    buttons: a.buttons ?? [],
  };
}

function normalizePersistedState(raw: PersistedState): PersistedState {
  return {
    ...raw,
    current_activity: normalizeActivity(raw.current_activity),
    presets: (raw.presets ?? []).map((p) => ({
      ...p,
      category: p.category || (p.builtin ? "dev" : "custom"),
      favorite: Boolean(p.favorite),
      activity: normalizeActivity(p.activity),
    })),
    settings: {
      close_to_tray: raw.settings?.close_to_tray ?? true,
      start_minimized: raw.settings?.start_minimized ?? false,
      auto_connect_on_launch: raw.settings?.auto_connect_on_launch ?? true,
      auto_check_updates: raw.settings?.auto_check_updates ?? true,
      live_auto_apply: raw.settings?.live_auto_apply ?? false,
      accent_theme: normalizeAccentTheme(raw.settings?.accent_theme),
    },
    rotation: {
      enabled: raw.rotation?.enabled ?? false,
      interval_minutes: raw.rotation?.interval_minutes ?? 15,
      shuffle: raw.rotation?.shuffle ?? false,
      preset_ids: raw.rotation?.preset_ids ?? [],
    },
  };
}

export default function App() {
  const [activeTab, setActiveTab] = useState<StudioTab>("studio");
  const [persisted, setPersisted] = useState<PersistedState | null>(null);
  const [draft, setDraft] = useState<ActivityConfig | null>(null);
  const [appVersion, setAppVersion] = useState("2.0.0");
  const [rpcStatus, setRpcStatus] = useState<RpcConnectionStatus>({
    kind: "idle",
  });
  const [rpcLogs, setRpcLogs] = useState<RpcLogEntry[]>([]);
  const [customAppName, setCustomAppName] = useState<string | null>(null);
  const [liveSyncing, setLiveSyncing] = useState(false);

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
  const [renameModalOpen, setRenameModalOpen] = useState(false);
  const [renamePresetValue, setRenamePresetValue] = useState("");
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const draftSaveTimerRef = useRef<number | null>(null);
  const liveApplyTimerRef = useRef<number | null>(null);

  const clearPendingDraftTimers = useCallback(() => {
    if (draftSaveTimerRef.current !== null) {
      window.clearTimeout(draftSaveTimerRef.current);
      draftSaveTimerRef.current = null;
    }
    if (liveApplyTimerRef.current !== null) {
      window.clearTimeout(liveApplyTimerRef.current);
      liveApplyTimerRef.current = null;
    }
    setLiveSyncing(false);
  }, []);

  const appendMockLog = useCallback(
    (level: RpcLogEntry["level"], message: string) => {
      const entry: RpcLogEntry = {
        timestamp_unix: Math.floor(Date.now() / 1000),
        level,
        message,
      };
      setRpcLogs((prev) => [entry, ...prev].slice(0, 100));
    },
    [],
  );

  const notify = useCallback((text: string, tone: "ok" | "error" = "ok") => {
    const id = Date.now();
    setToast({ id, text, tone });
    window.setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 3400);
  }, []);

  // Apply dynamic accent theme to root document element
  const currentAccent = normalizeAccentTheme(persisted?.settings.accent_theme);
  useEffect(() => {
    document.documentElement.dataset.accent = currentAccent;
  }, [currentAccent]);

  const checkUpdatesNow = useCallback(
    async (silent = false) => {
      setCheckingUpdate(true);
      setUpdateError(null);
      try {
        if (!isTauriRuntime()) {
          const mockRes: UpdateCheckResult = {
            current_version: appVersion,
            latest_version: appVersion,
            update_available: false,
            release_name: `VibeCord v${appVersion}`,
            release_notes: "",
            published_at: null,
            html_url: "https://github.com/blinoed-UWU/vibecord/releases",
            asset_name: null,
            asset_url: null,
            asset_size: null,
            checksums_url: null,
            can_self_update: false,
            self_update_hint: null,
          };
          setUpdateInfo(mockRes);
          if (!silent) {
            notify(`Установлена актуальная версия v${appVersion}`, "ok");
          }
          return;
        }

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
    },
    [appVersion, notify],
  );

  useEffect(() => {
    let mounted = true;

    if (!isTauriRuntime()) {
      const mock = createMockInitialData();
      setPersisted(mock.persisted);
      setDraft(mock.persisted.current_activity);
      setRpcStatus(mock.rpcStatus);
      setAppVersion(mock.version);
      setRpcLogs([...mock.logs].reverse());
      return () => {
        mounted = false;
      };
    }

    async function init() {
      try {
        const [initialState, initialRpc, version] = await invoke<
          [PersistedState, RpcConnectionStatus, string]
        >("get_initial_state");
        if (!mounted) return;
        const normalized = normalizePersistedState(initialState);
        setPersisted(normalized);
        setDraft(normalized.current_activity);
        setRpcStatus(initialRpc);
        setAppVersion(version);
      } catch (err) {
        notify(`Ошибка загрузки настроек: ${String(err)}`, "error");
      }

      try {
        const logs = await invoke<RpcLogEntry[]>("get_rpc_logs");
        if (mounted && Array.isArray(logs)) {
          setRpcLogs([...logs].reverse().slice(0, 100));
        }
      } catch {
        // Optional diagnostics log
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
      listen<RpcLogEntry>("rpc://log", (event) => {
        setRpcLogs((prev) => [event.payload, ...prev].slice(0, 100));
      }),
      listen<PersistedState>("app://state-changed", (event) => {
        clearPendingDraftTimers();
        const normalized = normalizePersistedState(event.payload);
        setPersisted(normalized);
        setDraft(normalized.current_activity);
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
      clearPendingDraftTimers();
      for (const p of unlistenPromises) {
        void p.then((unlisten) => unlisten());
      }
    };
  }, [checkUpdatesNow, clearPendingDraftTimers, notify]);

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

  const handleDraftChange = useCallback(
    (next: ActivityConfig) => {
      setDraft(next);

      // 400ms debounced persistence to disk
      if (draftSaveTimerRef.current !== null) {
        window.clearTimeout(draftSaveTimerRef.current);
      }
      draftSaveTimerRef.current = window.setTimeout(() => {
        draftSaveTimerRef.current = null;
        if (isTauriRuntime()) {
          void invoke("save_draft_activity", { activity: next });
        } else {
          setPersisted((prev) =>
            prev ? { ...prev, current_activity: next } : prev,
          );
        }
      }, 400);

      // 1200ms debounced Live Auto-Apply when enabled and Discord RPC is connected
      if (liveApplyTimerRef.current !== null) {
        window.clearTimeout(liveApplyTimerRef.current);
        liveApplyTimerRef.current = null;
      }

      if (persisted?.settings.live_auto_apply && rpcStatus.kind === "connected") {
        setLiveSyncing(true);
        liveApplyTimerRef.current = window.setTimeout(() => {
          liveApplyTimerRef.current = null;
          if (isTauriRuntime()) {
            void invoke<PersistedState>("apply_activity", {
              activity: next,
              resetTimer: false,
            })
              .then((updated) => {
                setPersisted(normalizePersistedState(updated));
              })
              .catch((err) => {
                notify(`Ошибка автосинхронизации: ${String(err)}`, "error");
              })
              .finally(() => {
                setLiveSyncing(false);
              });
          } else {
            setPersisted((prev) =>
              prev ? { ...prev, current_activity: next } : prev,
            );
            appendMockLog(
              "ok",
              `Автосинхронизация: применен статус «${next.details || "Без заголовка"}»`,
            );
            setLiveSyncing(false);
          }
        }, 1200);
      } else {
        setLiveSyncing(false);
      }
    },
    [
      appendMockLog,
      notify,
      persisted?.settings.live_auto_apply,
      rpcStatus.kind,
    ],
  );

  const handleSelectPreset = async (presetId: string) => {
    clearPendingDraftTimers();
    try {
      if (!isTauriRuntime()) {
        setPersisted((prev) => {
          if (!prev) return prev;
          const found = prev.presets.find((p) => p.id === presetId);
          if (!found) return prev;
          setDraft({ ...found.activity });
          return {
            ...prev,
            active_preset_id: found.id,
            current_activity: { ...found.activity },
          };
        });
        setCustomAppName(null);
        if (rpcStatus.kind === "connected") {
          appendMockLog("ok", `Применен пресет (${presetId})`);
          notify("Пресет применен в Discord", "ok");
        }
        return;
      }

      const next = normalizePersistedState(
        await invoke<PersistedState>("select_preset", {
          presetId,
          applyIfConnected: true,
        }),
      );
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

  const handleToggleFavorite = async (presetId: string) => {
    try {
      if (!isTauriRuntime()) {
        setPersisted((prev) => {
          if (!prev) return prev;
          return {
            ...prev,
            presets: prev.presets.map((p) =>
              p.id === presetId ? { ...p, favorite: !p.favorite } : p,
            ),
          };
        });
        return;
      }

      const next = normalizePersistedState(
        await invoke<PersistedState>("toggle_favorite_preset", { presetId }),
      );
      setPersisted(next);
    } catch (err) {
      notify(String(err), "error");
    }
  };

  const handleStartOrUpdate = useCallback(
    async (resetTimer: boolean) => {
      if (!draft) return;
      clearPendingDraftTimers();
      try {
        if (!isTauriRuntime()) {
          const now = Math.floor(Date.now() / 1000);
          setPersisted((prev) =>
            prev ? { ...prev, current_activity: draft } : prev,
          );
          setRpcStatus((prev) => ({
            kind: "connected",
            user:
              prev.kind === "connected"
                ? prev.user
                : {
                    id: "777000111222333444",
                    username: "blinoed",
                    global_name: "blinoed",
                    avatar_url: null,
                  },
            since_unix:
              resetTimer || prev.kind !== "connected" ? now : prev.since_unix,
            client_id: draft.client_id,
            socket_path: "/run/user/1000/discord-ipc-0",
          }));
          appendMockLog(
            "ok",
            `Статус «${draft.details || "Без заголовка"}» отправлен в Discord`,
          );
          notify(
            resetTimer ? "Статус включен в Discord" : "Статус обновлен в Discord",
            "ok",
          );
          return;
        }

        const next = normalizePersistedState(
          await invoke<PersistedState>("apply_activity", {
            activity: draft,
            resetTimer,
          }),
        );
        setPersisted(next);
        notify(
          resetTimer ? "Подключение к Discord..." : "Статус обновлен в Discord",
          "ok",
        );
      } catch (err) {
        notify(String(err), "error");
      }
    },
    [appendMockLog, clearPendingDraftTimers, draft, notify],
  );

  const handleResetTimer = async () => {
    try {
      if (!isTauriRuntime()) {
        const now = Math.floor(Date.now() / 1000);
        setRpcStatus((prev) =>
          prev.kind === "connected" ? { ...prev, since_unix: now } : prev,
        );
        appendMockLog("info", "Таймер активности сброшен на 00:00");
        notify("Таймер активности сброшен", "ok");
        return;
      }

      await invoke("reset_rpc_timer");
      notify("Таймер активности сброшен", "ok");
    } catch (err) {
      notify(String(err), "error");
    }
  };

  const handleStopRpc = async () => {
    clearPendingDraftTimers();
    try {
      if (!isTauriRuntime()) {
        setRpcStatus({ kind: "idle" });
        appendMockLog("info", "Отключено от Discord IPC");
        notify("Статус в Discord выключен", "ok");
        return;
      }

      await invoke("disconnect_rpc");
      notify("Статус в Discord выключен", "ok");
    } catch (err) {
      notify(String(err), "error");
    }
  };

  const handleReconnectRpc = async () => {
    clearPendingDraftTimers();
    try {
      if (!isTauriRuntime()) {
        const now = Math.floor(Date.now() / 1000);
        setRpcStatus({
          kind: "connected",
          user: {
            id: "777000111222333444",
            username: "blinoed",
            global_name: "blinoed",
            avatar_url: null,
          },
          since_unix: now,
          client_id: draft?.client_id ?? "1102935778570547282",
          socket_path: "/run/user/1000/discord-ipc-0",
        });
        appendMockLog(
          "ok",
          "Переподключено к /run/user/1000/discord-ipc-0",
        );
        notify("Подключение к Discord обновлено", "ok");
        return;
      }

      await invoke("reconnect_rpc");
      notify("Переподключение к Discord...", "ok");
    } catch (err) {
      notify(String(err), "error");
    }
  };

  const handleClearLogs = async () => {
    try {
      if (isTauriRuntime()) {
        await invoke("clear_rpc_logs");
      }
      setRpcLogs([]);
      notify("Журнал событий очищен", "ok");
    } catch (err) {
      notify(String(err), "error");
    }
  };

  const handleSaveToActivePreset = useCallback(async () => {
    if (!activePreset || !draft) return;
    clearPendingDraftTimers();
    try {
      const updated: Preset = {
        ...activePreset,
        activity: draft,
      };
      if (!isTauriRuntime()) {
        setPersisted((prev) => {
          if (!prev) return prev;
          return {
            ...prev,
            current_activity: draft,
            presets: prev.presets.map((p) =>
              p.id === updated.id ? updated : p,
            ),
          };
        });
        notify(`Пресет «${updated.name}» сохранен`, "ok");
        return;
      }

      const next = normalizePersistedState(
        await invoke<PersistedState>("save_preset", { preset: updated }),
      );
      setPersisted(next);
      notify(`Пресет «${updated.name}» сохранен`, "ok");
    } catch (err) {
      notify(String(err), "error");
    }
  }, [activePreset, clearPendingDraftTimers, draft, notify]);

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
        category: "custom",
        favorite: false,
        activity: draft,
      };
      if (!isTauriRuntime()) {
        setPersisted((prev) =>
          prev
            ? {
                ...prev,
                active_preset_id: preset.id,
                current_activity: preset.activity,
                presets: [...prev.presets, preset],
              }
            : prev,
        );
        setNewPresetName("");
        setNewPresetModalOpen(false);
        notify(`Создан пресет «${cleanName}»`, "ok");
        return;
      }

      const next = normalizePersistedState(
        await invoke<PersistedState>("save_preset", { preset }),
      );
      setPersisted(next);
      setNewPresetName("");
      setNewPresetModalOpen(false);
      notify(`Создан пресет «${cleanName}»`, "ok");
    } catch (err) {
      notify(String(err), "error");
    }
  };

  const handleRenameActivePreset = async () => {
    if (!activePreset) return;
    const cleanName = renamePresetValue.trim();
    if (!cleanName) {
      notify("Введите новое название пресета", "error");
      return;
    }
    try {
      if (!isTauriRuntime()) {
        setPersisted((prev) =>
          prev
            ? {
                ...prev,
                presets: prev.presets.map((p) =>
                  p.id === activePreset.id ? { ...p, name: cleanName } : p,
                ),
              }
            : prev,
        );
        setRenameModalOpen(false);
        notify(`Пресет переименован в «${cleanName}»`, "ok");
        return;
      }

      const next = normalizePersistedState(
        await invoke<PersistedState>("rename_preset", {
          presetId: activePreset.id,
          name: cleanName,
        }),
      );
      setPersisted(next);
      setRenameModalOpen(false);
      notify(`Пресет переименован в «${cleanName}»`, "ok");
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
        category: "custom",
        favorite: false,
        activity: draft,
      };
      if (!isTauriRuntime()) {
        setPersisted((prev) =>
          prev
            ? {
                ...prev,
                active_preset_id: preset.id,
                current_activity: preset.activity,
                presets: [...prev.presets, preset],
              }
            : prev,
        );
        notify(`Создана копия «${preset.name}»`, "ok");
        return;
      }

      const next = normalizePersistedState(
        await invoke<PersistedState>("save_preset", { preset }),
      );
      setPersisted(next);
      notify(`Создана копия «${preset.name}»`, "ok");
    } catch (err) {
      notify(String(err), "error");
    }
  };

  const handleDeleteActive = async () => {
    if (!activePreset || activePreset.builtin) return;
    clearPendingDraftTimers();
    try {
      if (!isTauriRuntime()) {
        setPersisted((prev) => {
          if (!prev) return prev;
          const remaining = prev.presets.filter(
            (p) => p.id !== activePreset.id,
          );
          if (remaining.length === 0) return prev;
          setDraft({ ...remaining[0].activity });
          return {
            ...prev,
            active_preset_id: remaining[0].id,
            current_activity: { ...remaining[0].activity },
            presets: remaining,
          };
        });
        notify(`Пресет «${activePreset.name}» удален`, "ok");
        return;
      }

      const next = normalizePersistedState(
        await invoke<PersistedState>("delete_preset", {
          presetId: activePreset.id,
        }),
      );
      setPersisted(next);
      setDraft(next.current_activity);
      notify(`Пресет «${activePreset.name}» удален`, "ok");
    } catch (err) {
      notify(String(err), "error");
    }
  };

  const handleResetBuiltin = async () => {
    if (!activePreset || !activePreset.builtin) return;
    clearPendingDraftTimers();
    try {
      if (!isTauriRuntime()) {
        notify(`Пресет «${activePreset.name}» уже в исходном виде`, "ok");
        return;
      }

      const next = normalizePersistedState(
        await invoke<PersistedState>("reset_builtin_preset", {
          presetId: activePreset.id,
        }),
      );
      setPersisted(next);
      setDraft(next.current_activity);
      notify(`Пресет «${activePreset.name}» сброшен к исходному`, "ok");
    } catch (err) {
      notify(String(err), "error");
    }
  };

  const handleExportPresets = async () => {
    if (!isTauriRuntime()) {
      notify(
        "Экспорт в JSON-файл доступен в настольном приложении VibeCord",
        "error",
      );
      return;
    }

    try {
      const filePath = await saveFileDialog({
        title: "Экспорт пресетов VibeCord",
        defaultPath: "vibecord-presets.json",
        filters: [{ name: "JSON файлы", extensions: ["json"] }],
      });
      if (!filePath) return;

      const count = await invoke<number>("export_presets_file", { filePath });
      notify(`Экспортировано пресетов: ${count}`, "ok");
    } catch (err) {
      notify(
        `Ошибка экспорта: ${err instanceof Error ? err.message : String(err)}`,
        "error",
      );
    }
  };

  const handleImportPresets = async () => {
    if (!isTauriRuntime()) {
      notify(
        "Импорт из JSON-файла доступен в настольном приложении VibeCord",
        "error",
      );
      return;
    }

    try {
      const selected = await openFileDialog({
        multiple: false,
        title: "Импорт пресетов VibeCord",
        filters: [{ name: "JSON файлы", extensions: ["json"] }],
      });
      if (!selected || Array.isArray(selected)) return;

      clearPendingDraftTimers();
      const [nextState, count] = await invoke<[PersistedState, number]>(
        "import_presets_file",
        { filePath: selected },
      );
      const normalized = normalizePersistedState(nextState);
      setPersisted(normalized);
      setDraft(normalized.current_activity);
      notify(`Импортировано пресетов: ${count}`, "ok");
    } catch (err) {
      notify(
        `Ошибка импорта: ${err instanceof Error ? err.message : String(err)}`,
        "error",
      );
    }
  };

  const handleUpdateRotation = async (rotation: RotationConfig) => {
    try {
      if (!isTauriRuntime()) {
        setPersisted((prev) => (prev ? { ...prev, rotation } : prev));
        return;
      }

      const next = normalizePersistedState(
        await invoke<PersistedState>("update_rotation", { rotation }),
      );
      setPersisted(next);
    } catch (err) {
      notify(String(err), "error");
    }
  };

  const handleTriggerRotationNext = async () => {
    clearPendingDraftTimers();
    try {
      if (!isTauriRuntime()) {
        setPersisted((prev) => {
          if (!prev || prev.presets.length === 0) return prev;
          const pool =
            prev.rotation.preset_ids.length > 0
              ? prev.presets.filter((p) =>
                  prev.rotation.preset_ids.includes(p.id),
                )
              : prev.presets;
          const effectivePool = pool.length > 0 ? pool : prev.presets;
          const curIdx = effectivePool.findIndex(
            (p) => p.id === prev.active_preset_id,
          );
          const nextPreset =
            effectivePool[(curIdx + 1) % effectivePool.length] ??
            effectivePool[0];
          setDraft({ ...nextPreset.activity });
          appendMockLog(
            "info",
            `Автосмена: переключено на «${nextPreset.name}»`,
          );
          notify(`Переключено на «${nextPreset.name}»`, "ok");
          return {
            ...prev,
            active_preset_id: nextPreset.id,
            current_activity: { ...nextPreset.activity },
          };
        });
        return;
      }

      const next = normalizePersistedState(
        await invoke<PersistedState>("trigger_rotation_next"),
      );
      setPersisted(next);
      setDraft(next.current_activity);
      const active = next.presets.find((p) => p.id === next.active_preset_id);
      notify(
        active
          ? `Переключено на «${active.name}»`
          : "Переключено на следующий пресет",
        "ok",
      );
    } catch (err) {
      notify(String(err), "error");
    }
  };

  const handleUpdateSettings = async (settings: AppSettings) => {
    if (!settings.live_auto_apply && liveApplyTimerRef.current !== null) {
      window.clearTimeout(liveApplyTimerRef.current);
      liveApplyTimerRef.current = null;
      setLiveSyncing(false);
    }

    try {
      if (!isTauriRuntime()) {
        setPersisted((prev) => (prev ? { ...prev, settings } : prev));
        return;
      }

      const next = normalizePersistedState(
        await invoke<PersistedState>("update_settings", { settings }),
      );
      setPersisted(next);
    } catch (err) {
      notify(String(err), "error");
    }
  };

  const handleToggleAutostart = async (enabled: boolean) => {
    if (!isTauriRuntime()) {
      setAutostartEnabled(enabled);
      notify(
        enabled
          ? "Автозапуск с системой включен"
          : "Автозапуск с системой выключен",
        "ok",
      );
      return;
    }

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
    if (!isTauriRuntime()) return;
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
    if (!isTauriRuntime()) return;
    await invoke("restart_after_update");
  };

  // Global keyboard shortcuts: Ctrl+Enter, Ctrl+S, Ctrl+K, Escape
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey;

      if (e.key === "Escape") {
        if (newPresetModalOpen) {
          setNewPresetModalOpen(false);
        } else if (renameModalOpen) {
          setRenameModalOpen(false);
        } else if (updateModalOpen && !installingUpdate) {
          setUpdateModalOpen(false);
        }
        return;
      }

      if (mod && e.key === "Enter") {
        e.preventDefault();
        void handleStartOrUpdate(rpcStatus.kind !== "connected");
        return;
      }

      if (mod && e.key.toLowerCase() === "s") {
        e.preventDefault();
        void handleSaveToActivePreset();
        return;
      }

      if (mod && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setActiveTab("studio");
        window.requestAnimationFrame(() => {
          searchInputRef.current?.focus();
          searchInputRef.current?.select();
        });
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    handleSaveToActivePreset,
    handleStartOrUpdate,
    installingUpdate,
    newPresetModalOpen,
    renameModalOpen,
    rpcStatus.kind,
    updateModalOpen,
  ]);

  if (!persisted || !draft) {
    return (
      <div className="flex h-full items-center justify-center bg-[var(--vc-canvas)] text-sm text-[var(--vc-text-muted)]">
        Загрузка VibeCord...
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col bg-[var(--vc-canvas)] text-[var(--vc-text)]">
      <HeaderBar
        appVersion={appVersion}
        rpcStatus={rpcStatus}
        liveAutoApply={persisted.settings.live_auto_apply}
        liveSyncing={liveSyncing}
        updateInfo={updateInfo}
        checkingUpdate={checkingUpdate}
        onOpenUpdater={() => {
          setUpdateModalOpen(true);
          if (!updateInfo) {
            void checkUpdatesNow(true);
          }
        }}
        onHideToTray={() => {
          if (isTauriRuntime()) {
            void invoke("hide_to_tray");
          } else {
            notify("Сворачивание в трей доступно в настольном приложении", "ok");
          }
        }}
      />

      <main className="flex-1 overflow-y-auto px-5 py-4">
        <div className="mx-auto grid max-w-[1200px] grid-cols-1 gap-4 lg:grid-cols-[1.52fr_1fr]">
          {/* Left Workspace Column with 3-tab Studio Navigation Bar */}
          <div className="space-y-4">
            <nav
              aria-label="Разделы студии VibeCord"
              className="flex flex-wrap items-center gap-1.5 rounded-xl border border-[var(--vc-border)] bg-[var(--vc-panel)] p-1.5"
            >
              <div role="tablist" className="flex w-full flex-wrap gap-1.5">
                {(
                  [
                    { id: "studio", label: "Студия", icon: Sliders },
                    { id: "rotation", label: "Автосмена", icon: RefreshCw },
                    {
                      id: "system",
                      label: "Система и журнал",
                      icon: Terminal,
                    },
                  ] as const
                ).map((tab) => {
                  const Icon = tab.icon;
                  const selected = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      id={`studio-tab-${tab.id}`}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      aria-controls={`studio-panel-${tab.id}`}
                      onClick={() => setActiveTab(tab.id)}
                      className={`inline-flex min-h-[34px] flex-1 items-center justify-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer sm:flex-initial ${
                        selected
                          ? "vc-pill-active font-semibold"
                          : "border-transparent text-[var(--vc-text-muted)] hover:bg-[var(--vc-panel-elevated)] hover:text-[var(--vc-text)]"
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{tab.label}</span>
                      {tab.id === "rotation" && persisted.rotation.enabled && (
                        <span
                          aria-label="Автосмена активна"
                          className="h-2 w-2 rounded-full bg-[#23A55A]"
                        />
                      )}
                      {tab.id === "system" && rpcStatus.kind === "error" && (
                        <span
                          aria-label="Есть ошибка подключения"
                          className="h-2 w-2 rounded-full bg-[#ED4245]"
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </nav>

            {/* Tab Panel: Studio */}
            {activeTab === "studio" && (
              <div
                id="studio-panel-studio"
                role="tabpanel"
                aria-labelledby="studio-tab-studio"
                className="space-y-4"
              >
                <PresetStrip
                  presets={persisted.presets}
                  activePresetId={persisted.active_preset_id}
                  hasUnsavedChanges={hasUnsavedChanges}
                  searchInputRef={searchInputRef}
                  onSelect={(id) => void handleSelectPreset(id)}
                  onToggleFavorite={(id) => void handleToggleFavorite(id)}
                  onCreateNew={() => {
                    setNewPresetName(draft.details.trim() || "Мой статус");
                    setNewPresetModalOpen(true);
                  }}
                  onSaveToActive={() => void handleSaveToActivePreset()}
                  onRenameActive={() => {
                    if (!activePreset) return;
                    setRenamePresetValue(activePreset.name);
                    setRenameModalOpen(true);
                  }}
                  onDuplicateActive={() => void handleDuplicateActive()}
                  onExportPresets={() => void handleExportPresets()}
                  onImportPresets={() => void handleImportPresets()}
                  onDeleteActive={() => void handleDeleteActive()}
                  onResetBuiltin={() => void handleResetBuiltin()}
                />

                <ActivityEditor
                  activity={draft}
                  onChange={handleDraftChange}
                  onAppNameResolved={setCustomAppName}
                  onNotify={notify}
                />
              </div>
            )}

            {/* Tab Panel: Rotation */}
            {activeTab === "rotation" && (
              <div
                id="studio-panel-rotation"
                role="tabpanel"
                aria-labelledby="studio-tab-rotation"
              >
                <RotationPanel
                  presets={persisted.presets}
                  activePresetId={persisted.active_preset_id}
                  rotation={persisted.rotation}
                  isConnected={rpcStatus.kind === "connected"}
                  onUpdateRotation={(r) => void handleUpdateRotation(r)}
                  onTriggerNext={() => void handleTriggerRotationNext()}
                />
              </div>
            )}

            {/* Tab Panel: System & IPC Diagnostics */}
            {activeTab === "system" && (
              <div
                id="studio-panel-system"
                role="tabpanel"
                aria-labelledby="studio-tab-system"
              >
                <SystemPanel
                  settings={persisted.settings}
                  autostartEnabled={autostartEnabled}
                  autostartBusy={autostartBusy}
                  rpcStatus={rpcStatus}
                  logs={rpcLogs}
                  onUpdateSettings={(s) => void handleUpdateSettings(s)}
                  onToggleAutostart={(en) => void handleToggleAutostart(en)}
                  onReconnectRpc={() => void handleReconnectRpc()}
                  onClearLogs={() => void handleClearLogs()}
                />
              </div>
            )}
          </div>

          {/* Persistent Sticky Right Column: Live Discord Profile Preview */}
          <aside className="lg:sticky lg:top-0 lg:self-start">
            <DiscordPreviewCard
              activity={draft}
              rpcStatus={rpcStatus}
              customAppName={customAppName}
              liveAutoApply={persisted.settings.live_auto_apply}
              liveSyncing={liveSyncing}
              onStartOrUpdate={(reset) => void handleStartOrUpdate(reset)}
              onResetTimer={() => void handleResetTimer()}
              onStop={() => void handleStopRpc()}
            />
          </aside>
        </div>
      </main>

      {/* New Preset Modal */}
      {newPresetModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="new-preset-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setNewPresetModalOpen(false);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-[2px]"
        >
          <div className="w-full max-w-sm rounded-2xl border border-[var(--vc-border-strong)] bg-[var(--vc-panel)] p-5 shadow-2xl">
            <h2
              id="new-preset-title"
              className="mb-1 text-base font-semibold text-[var(--vc-text)]"
            >
              Новый пресет
            </h2>
            <p className="mb-3 text-xs text-[var(--vc-text-muted)]">
              Сохранит текущие поля, обложку, группу и таймер как отдельный пресет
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
              className="vc-input w-full rounded-lg px-3 py-2 text-sm"
            />
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setNewPresetModalOpen(false)}
                className="min-h-[34px] rounded-lg border border-[var(--vc-border-strong)] bg-[var(--vc-panel-elevated)] px-3.5 py-1.5 text-xs font-medium text-[#CFD6E4] hover:text-white cursor-pointer"
              >
                Отмена
              </button>
              <button
                type="button"
                onClick={() => void handleCreateCustomPreset()}
                className="vc-btn-primary min-h-[34px] rounded-lg px-4 py-1.5 text-xs font-semibold cursor-pointer"
              >
                Создать пресет
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Rename Preset Modal */}
      {renameModalOpen && activePreset && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="rename-preset-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setRenameModalOpen(false);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-[2px]"
        >
          <div className="w-full max-w-sm rounded-2xl border border-[var(--vc-border-strong)] bg-[var(--vc-panel)] p-5 shadow-2xl">
            <h2
              id="rename-preset-title"
              className="mb-1 text-base font-semibold text-[var(--vc-text)]"
            >
              Переименовать пресет
            </h2>
            <p className="mb-3 text-xs text-[var(--vc-text-muted)]">
              Новое отображаемое имя для «{activePreset.name}»
            </p>
            <label
              htmlFor="rename-preset-input"
              className="mb-1 block text-xs font-medium text-[#D8DEE9]"
            >
              Название
            </label>
            <input
              id="rename-preset-input"
              type="text"
              autoFocus
              maxLength={48}
              value={renamePresetValue}
              onChange={(e) => setRenamePresetValue(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") void handleRenameActivePreset();
                if (e.key === "Escape") setRenameModalOpen(false);
              }}
              className="vc-input w-full rounded-lg px-3 py-2 text-sm"
            />
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRenameModalOpen(false)}
                className="min-h-[34px] rounded-lg border border-[var(--vc-border-strong)] bg-[var(--vc-panel-elevated)] px-3.5 py-1.5 text-xs font-medium text-[#CFD6E4] hover:text-white cursor-pointer"
              >
                Отмена
              </button>
              <button
                type="button"
                onClick={() => void handleRenameActivePreset()}
                className="vc-btn-primary min-h-[34px] rounded-lg px-4 py-1.5 text-xs font-semibold cursor-pointer"
              >
                Сохранить имя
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
              : "border-[#23A55A]/45 bg-[#13241B] text-[#B6F7D0]"
          }`}
        >
          {toast.text}
        </div>
      )}
    </div>
  );
}
