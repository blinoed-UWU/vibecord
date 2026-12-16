export type TimestampMode = "none" | "elapsed" | "custom_backdate" | "countdown";

export interface ActivityButton {
  label: string;
  url: string;
}

export interface ActivityConfig {
  client_id: string;
  activity_type: number; // 0 = Playing, 2 = Listening, 3 = Watching, 5 = Competing
  status_display_type: number; // 0 = App Name, 1 = State, 2 = Details
  details: string;
  state: string;
  large_image: string;
  large_text: string;
  small_image: string;
  small_text: string;
  timestamp_mode: TimestampMode;
  backdate_hours: number;
  countdown_minutes: number;
  buttons: ActivityButton[];
}

export interface Preset {
  id: string;
  name: string;
  builtin: boolean;
  activity: ActivityConfig;
}

export interface AppSettings {
  close_to_tray: boolean;
  start_minimized: boolean;
  auto_connect_on_launch: boolean;
  auto_check_updates: boolean;
}

export interface PersistedState {
  active_preset_id: string;
  current_activity: ActivityConfig;
  presets: Preset[];
  settings: AppSettings;
}

export interface DiscordUser {
  id: string;
  username: string;
  global_name: string | null;
  avatar_url: string | null;
}

export type RpcConnectionStatus =
  | { kind: "idle" }
  | { kind: "connecting" }
  | {
      kind: "connected";
      user: DiscordUser | null;
      since_unix: number;
      client_id: string;
    }
  | {
      kind: "reconnecting";
      attempt: number;
      last_error: string;
    }
  | {
      kind: "error";
      message: string;
    };

export interface DiscordAppLookup {
  id: string;
  name: string;
  icon_url: string | null;
}

export interface UpdateCheckResult {
  current_version: string;
  latest_version: string;
  update_available: boolean;
  release_name: string;
  release_notes: string;
  published_at: string | null;
  html_url: string;
  asset_name: string | null;
  asset_url: string | null;
  asset_size: number | null;
  checksums_url: string | null;
  can_self_update: boolean;
  self_update_hint: string | null;
}

export interface UpdateProgressEvent {
  stage: string;
  downloaded_bytes: number;
  total_bytes: number | null;
  percent: number;
  message: string;
}
