use std::io::{self, Read, Write};
use std::sync::mpsc::{self, Receiver, RecvTimeoutError, Sender};
use std::sync::{Arc, Mutex};
use std::thread::{self, JoinHandle};
use std::time::{Duration, SystemTime, UNIX_EPOCH};

use serde_json::{json, Value};
use thiserror::Error;
use uuid::Uuid;

use crate::models::{
    ActivityConfig, DiscordUser, RpcConnectionStatus, RpcLogEntry, TimestampMode,
};

const OPCODE_HANDSHAKE: u32 = 0;
const OPCODE_FRAME: u32 = 1;
const OPCODE_CLOSE: u32 = 2;
const OPCODE_PING: u32 = 3;
const OPCODE_PONG: u32 = 4;

const MAX_FRAME_LEN: usize = 1_048_576;

#[derive(Debug, Error)]
pub enum RpcError {
    #[error("Discord не запущен или IPC-сокет не найден (запустите десктопный Discord)")]
    DiscordNotFound,
    #[error("ошибка ввода-вывода Discord IPC: {0}")]
    Io(#[from] io::Error),
    #[error("некорректный ответ Discord IPC: {0}")]
    Protocol(String),
    #[error("Discord отклонил запрос: {0}")]
    DiscordRejected(String),
    #[error("некорректный Client ID (должен содержать 17–20 цифр)")]
    InvalidClientId,
}

#[derive(Debug, Clone)]
pub struct VerifyRpcReport {
    pub socket_path: String,
    pub client_id: String,
    pub user: Option<DiscordUser>,
    pub activity_accepted: bool,
    pub used_status_display_type: bool,
    pub response_cmd: Option<String>,
    pub details: Option<String>,
    pub state: Option<String>,
}

/// Sanitize a Discord Rich Presence string according to Discord IPC rules:
/// - Trim surrounding whitespace; empty strings are omitted (`None`) because Discord rejects `""`.
/// - Single-character strings are padded to 2 chars (Discord minimum length is 2).
/// - Truncates safely on UTF-8 char boundaries so UTF-16 code-unit length <= `max_utf16`.
pub fn sanitize_discord_text(input: &str, max_utf16: usize) -> Option<String> {
    let trimmed = input.trim();
    if trimmed.is_empty() {
        return None;
    }

    let mut out = String::new();
    let mut utf16_len = 0usize;
    for ch in trimmed.chars() {
        let ch_utf16 = ch.len_utf16();
        if utf16_len + ch_utf16 > max_utf16 {
            break;
        }
        out.push(ch);
        utf16_len += ch_utf16;
    }

    if out.is_empty() {
        return None;
    }
    if utf16_len < 2 && max_utf16 >= 2 {
        out.push(' ');
    }
    Some(out)
}

pub fn validate_client_id(client_id: &str) -> Result<String, RpcError> {
    let trimmed = client_id.trim();
    if trimmed.len() >= 17 && trimmed.len() <= 20 && trimmed.chars().all(|c| c.is_ascii_digit()) {
        Ok(trimmed.to_string())
    } else {
        Err(RpcError::InvalidClientId)
    }
}

pub fn encode_ipc_frame(opcode: u32, payload: &Value) -> Result<Vec<u8>, RpcError> {
    let body = serde_json::to_vec(payload)
        .map_err(|e| RpcError::Protocol(format!("ошибка сериализации JSON: {e}")))?;
    if body.len() > MAX_FRAME_LEN {
        return Err(RpcError::Protocol(
            "размер пакета превышает допустимый лимит".to_string(),
        ));
    }
    let mut buf = Vec::with_capacity(8 + body.len());
    buf.extend_from_slice(&opcode.to_le_bytes());
    buf.extend_from_slice(&(body.len() as u32).to_le_bytes());
    buf.extend_from_slice(&body);
    Ok(buf)
}

pub fn decode_ipc_frame<R: Read>(reader: &mut R) -> Result<(u32, Value), RpcError> {
    let mut header = [0u8; 8];
    reader.read_exact(&mut header)?;
    let opcode = u32::from_le_bytes([header[0], header[1], header[2], header[3]]);
    let length = u32::from_le_bytes([header[4], header[5], header[6], header[7]]) as usize;
    if length > MAX_FRAME_LEN {
        return Err(RpcError::Protocol(format!(
            "слишком большой размер кадра: {length} байт"
        )));
    }
    let mut body = vec![0u8; length];
    reader.read_exact(&mut body)?;
    let value: Value = serde_json::from_slice(&body)
        .map_err(|e| RpcError::Protocol(format!("некорректный JSON от Discord: {e}")))?;
    Ok((opcode, value))
}

pub fn build_activity_json(
    cfg: &ActivityConfig,
    session_start_unix: u64,
    now_unix: u64,
    include_status_display_type: bool,
    force_playing_type: bool,
) -> Value {
    let mut activity = serde_json::Map::new();

    let activity_type = if force_playing_type {
        0
    } else {
        match cfg.activity_type {
            0 | 2 | 3 | 5 => cfg.activity_type,
            _ => 0,
        }
    };
    activity.insert("type".to_string(), json!(activity_type));

    if include_status_display_type {
        let sdt = match cfg.status_display_type {
            0..=2 => cfg.status_display_type,
            _ => 2,
        };
        activity.insert("status_display_type".to_string(), json!(sdt));
    }

    if let Some(details) = sanitize_discord_text(&cfg.details, 128) {
        activity.insert("details".to_string(), json!(details));
    }
    if let Some(state) = sanitize_discord_text(&cfg.state, 128) {
        activity.insert("state".to_string(), json!(state));
    }

    // Assets (omit entirely if neither image is set)
    let large_image = cfg.large_image.trim();
    let small_image = cfg.small_image.trim();
    if !large_image.is_empty() || !small_image.is_empty() {
        let mut assets = serde_json::Map::new();
        if !large_image.is_empty() {
            let truncated = large_image.chars().take(256).collect::<String>();
            assets.insert("large_image".to_string(), json!(truncated));
            if let Some(text) = sanitize_discord_text(&cfg.large_text, 128) {
                assets.insert("large_text".to_string(), json!(text));
            }
        }
        if !small_image.is_empty() {
            let truncated = small_image.chars().take(256).collect::<String>();
            assets.insert("small_image".to_string(), json!(truncated));
            if let Some(text) = sanitize_discord_text(&cfg.small_text, 128) {
                assets.insert("small_text".to_string(), json!(text));
            }
        }
        if !assets.is_empty() {
            activity.insert("assets".to_string(), Value::Object(assets));
        }
    }

    // Timestamps
    match cfg.timestamp_mode {
        TimestampMode::None => {}
        TimestampMode::Elapsed => {
            activity.insert("timestamps".to_string(), json!({ "start": session_start_unix }));
        }
        TimestampMode::CustomBackdate => {
            let offset_secs = u64::from(cfg.backdate_hours.clamp(1, 999)) * 3600;
            let start = now_unix.saturating_sub(offset_secs);
            activity.insert("timestamps".to_string(), json!({ "start": start }));
        }
        TimestampMode::Countdown => {
            let end = session_start_unix + u64::from(cfg.countdown_minutes.clamp(1, 10_080)) * 60;
            activity.insert(
                "timestamps".to_string(),
                json!({ "start": session_start_unix, "end": end }),
            );
        }
    }

    // Party size (auto-clamp effective_max >= party_size and cap both to 1..=9999 when enabled)
    if cfg.party_size > 0 && cfg.party_max > 0 {
        let clamped_size = cfg.party_size.clamp(1, 9999);
        let effective_max = cfg.party_max.max(cfg.party_size).clamp(1, 9999);
        activity.insert(
            "party".to_string(),
            json!({
                "id": "vibecord-party",
                "size": [clamped_size, effective_max],
            }),
        );
    }

    // Buttons (max 2 valid buttons with http/https URLs)
    let buttons: Vec<Value> = cfg
        .buttons
        .iter()
        .filter_map(|btn| {
            let url = btn.url.trim();
            if !(url.starts_with("https://") || url.starts_with("http://")) {
                return None;
            }
            let label = sanitize_discord_text(&btn.label, 32)?;
            Some(json!({ "label": label, "url": url }))
        })
        .take(2)
        .collect();
    if !buttons.is_empty() {
        activity.insert("buttons".to_string(), Value::Array(buttons));
    }

    Value::Object(activity)
}

fn parse_ready_user(payload: &Value) -> Option<DiscordUser> {
    let user = payload.get("data")?.get("user")?;
    let id = user.get("id")?.as_str()?.to_string();
    let username = user.get("username")?.as_str()?.to_string();
    let global_name = user
        .get("global_name")
        .and_then(Value::as_str)
        .filter(|s| !s.is_empty())
        .map(ToString::to_string);
    let avatar_url = user
        .get("avatar")
        .and_then(Value::as_str)
        .filter(|s| !s.is_empty())
        .map(|hash| format!("https://cdn.discordapp.com/avatars/{id}/{hash}.png?size=128"));

    Some(DiscordUser {
        id,
        username,
        global_name,
        avatar_url,
    })
}

fn extract_discord_error(payload: &Value) -> Option<String> {
    if payload.get("evt").and_then(Value::as_str) == Some("ERROR") {
        let msg = payload
            .get("data")
            .and_then(|d| d.get("message"))
            .and_then(Value::as_str)
            .unwrap_or("неизвестная ошибка Discord RPC");
        return Some(msg.to_string());
    }
    None
}

pub(crate) fn unix_now() -> u64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_secs())
        .unwrap_or(0)
}

// ============================================================================
// Cross-Platform IPC Transport
// ============================================================================

#[cfg(unix)]
struct IpcSocket {
    stream: std::os::unix::net::UnixStream,
    path: String,
}

#[cfg(unix)]
impl IpcSocket {
    fn connect_any() -> Result<Self, RpcError> {
        let mut dirs: Vec<String> = Vec::new();
        if let Ok(xdg) = std::env::var("XDG_RUNTIME_DIR") {
            if !xdg.is_empty() {
                dirs.push(xdg.clone());
                dirs.push(format!("{xdg}/app/com.discordapp.Discord"));
                dirs.push(format!("{xdg}/app/dev.vencord.Vesktop"));
                dirs.push(format!("{xdg}/snap.discord"));
            }
        }
        // Fallback UID paths in case XDG_RUNTIME_DIR is absent
        if let Ok(uid_out) = std::fs::read_to_string("/proc/self/loginuid") {
            let uid = uid_out.trim();
            if !uid.is_empty() && uid != "4294967295" {
                let run_dir = format!("/run/user/{uid}");
                if !dirs.contains(&run_dir) {
                    dirs.push(run_dir);
                }
            }
        }
        for var in ["TMPDIR", "TMP", "TEMP"] {
            if let Ok(val) = std::env::var(var) {
                if !val.is_empty() && !dirs.contains(&val) {
                    dirs.push(val);
                }
            }
        }
        if !dirs.iter().any(|d| d == "/tmp") {
            dirs.push("/tmp".to_string());
        }

        for dir in dirs {
            for idx in 0..10 {
                let candidate = format!("{}/discord-ipc-{idx}", dir.trim_end_matches('/'));
                if let Ok(stream) = std::os::unix::net::UnixStream::connect(&candidate) {
                    let _ = stream.set_read_timeout(Some(Duration::from_secs(4)));
                    let _ = stream.set_write_timeout(Some(Duration::from_secs(4)));
                    return Ok(Self {
                        stream,
                        path: candidate,
                    });
                }
            }
        }
        Err(RpcError::DiscordNotFound)
    }

    fn set_read_timeout(&self, timeout: Option<Duration>) {
        let _ = self.stream.set_read_timeout(timeout);
    }

    fn path(&self) -> &str {
        &self.path
    }
}

#[cfg(unix)]
impl Read for IpcSocket {
    fn read(&mut self, buf: &mut [u8]) -> io::Result<usize> {
        self.stream.read(buf)
    }
}

#[cfg(unix)]
impl Write for IpcSocket {
    fn write(&mut self, buf: &[u8]) -> io::Result<usize> {
        self.stream.write(buf)
    }

    fn flush(&mut self) -> io::Result<()> {
        self.stream.flush()
    }
}

#[cfg(windows)]
struct IpcSocket {
    file: std::fs::File,
    path: String,
}

#[cfg(windows)]
impl IpcSocket {
    fn connect_any() -> Result<Self, RpcError> {
        for idx in 0..10 {
            let candidate = format!(r"\\.\pipe\discord-ipc-{idx}");
            if let Ok(file) = std::fs::OpenOptions::new()
                .read(true)
                .write(true)
                .open(&candidate)
            {
                return Ok(Self {
                    file,
                    path: candidate,
                });
            }
        }
        Err(RpcError::DiscordNotFound)
    }

    fn set_read_timeout(&self, _timeout: Option<Duration>) {}

    fn path(&self) -> &str {
        &self.path
    }
}

#[cfg(windows)]
impl Read for IpcSocket {
    fn read(&mut self, buf: &mut [u8]) -> io::Result<usize> {
        self.file.read(buf)
    }
}

#[cfg(windows)]
impl Write for IpcSocket {
    fn write(&mut self, buf: &[u8]) -> io::Result<usize> {
        self.file.write(buf)
    }

    fn flush(&mut self) -> io::Result<()> {
        self.file.flush()
    }
}

// ============================================================================
// Active Discord Session
// ============================================================================

struct DiscordSession {
    socket: IpcSocket,
    client_id: String,
    user: Option<DiscordUser>,
}

impl DiscordSession {
    fn connect(client_id: &str) -> Result<Self, RpcError> {
        let valid_id = validate_client_id(client_id)?;
        let mut socket = IpcSocket::connect_any()?;
        let handshake = json!({
            "v": 1,
            "client_id": valid_id,
        });
        let raw = encode_ipc_frame(OPCODE_HANDSHAKE, &handshake)?;
        socket.write_all(&raw)?;
        socket.flush()?;

        let (op, response) = decode_ipc_frame(&mut socket)?;
        if op == OPCODE_CLOSE {
            let msg = response
                .get("message")
                .and_then(Value::as_str)
                .unwrap_or("Discord закрыл IPC-соединение (проверьте Client ID)");
            return Err(RpcError::DiscordRejected(msg.to_string()));
        }
        if let Some(err) = extract_discord_error(&response) {
            return Err(RpcError::DiscordRejected(err));
        }

        let user = parse_ready_user(&response);
        Ok(Self {
            socket,
            client_id: valid_id,
            user,
        })
    }

    fn send_and_read(&mut self, opcode: u32, payload: &Value) -> Result<Value, RpcError> {
        self.socket.set_read_timeout(Some(Duration::from_secs(4)));
        let raw = encode_ipc_frame(opcode, payload)?;
        self.socket.write_all(&raw)?;
        self.socket.flush()?;

        for _ in 0..8 {
            let (op, val) = decode_ipc_frame(&mut self.socket)?;
            match op {
                OPCODE_PING => {
                    let pong = encode_ipc_frame(OPCODE_PONG, &val)?;
                    self.socket.write_all(&pong)?;
                    self.socket.flush()?;
                }
                OPCODE_CLOSE => {
                    let msg = val
                        .get("message")
                        .and_then(Value::as_str)
                        .unwrap_or("Discord закрыл соединение");
                    return Err(RpcError::DiscordRejected(msg.to_string()));
                }
                OPCODE_FRAME => return Ok(val),
                _ => {}
            }
        }
        Err(RpcError::Protocol(
            "не получен ответ от Discord на команду SET_ACTIVITY".to_string(),
        ))
    }

    fn set_activity(
        &mut self,
        cfg: &ActivityConfig,
        session_start_unix: u64,
    ) -> Result<(Value, bool), RpcError> {
        let now = unix_now();

        // Attempt 1: full modern payload with status_display_type
        let activity = build_activity_json(cfg, session_start_unix, now, true, false);
        let payload = json!({
            "cmd": "SET_ACTIVITY",
            "args": {
                "pid": std::process::id(),
                "activity": activity,
            },
            "nonce": Uuid::new_v4().to_string(),
        });
        let resp = self.send_and_read(OPCODE_FRAME, &payload)?;
        if extract_discord_error(&resp).is_none() {
            return Ok((resp, true));
        }

        // Attempt 2: fallback without status_display_type for legacy Discord builds
        let fallback_activity = build_activity_json(cfg, session_start_unix, now, false, false);
        let fallback_payload = json!({
            "cmd": "SET_ACTIVITY",
            "args": {
                "pid": std::process::id(),
                "activity": fallback_activity,
            },
            "nonce": Uuid::new_v4().to_string(),
        });
        let resp2 = self.send_and_read(OPCODE_FRAME, &fallback_payload)?;
        if extract_discord_error(&resp2).is_none() {
            return Ok((resp2, false));
        }

        // Attempt 3: minimal compatibility fallback (type: 0)
        let compat_activity = build_activity_json(cfg, session_start_unix, now, false, true);
        let compat_payload = json!({
            "cmd": "SET_ACTIVITY",
            "args": {
                "pid": std::process::id(),
                "activity": compat_activity,
            },
            "nonce": Uuid::new_v4().to_string(),
        });
        let resp3 = self.send_and_read(OPCODE_FRAME, &compat_payload)?;
        if let Some(err) = extract_discord_error(&resp3) {
            return Err(RpcError::DiscordRejected(err));
        }
        Ok((resp3, false))
    }

    fn clear_activity(&mut self) -> Result<(), RpcError> {
        let payload = json!({
            "cmd": "SET_ACTIVITY",
            "args": {
                "pid": std::process::id(),
                "activity": Value::Null,
            },
            "nonce": Uuid::new_v4().to_string(),
        });
        let _ = self.send_and_read(OPCODE_FRAME, &payload);
        Ok(())
    }

    /// Poll incoming frames briefly on Unix to answer PINGs and detect socket EOF cleanly.
    fn poll_health(&mut self) -> Result<(), RpcError> {
        #[cfg(unix)]
        {
            self.socket.set_read_timeout(Some(Duration::from_millis(80)));
            match decode_ipc_frame(&mut self.socket) {
                Ok((OPCODE_PING, val)) => {
                    let pong = encode_ipc_frame(OPCODE_PONG, &val)?;
                    self.socket.write_all(&pong)?;
                    self.socket.flush()?;
                    Ok(())
                }
                Ok((OPCODE_CLOSE, _)) => Err(RpcError::Io(io::Error::new(
                    io::ErrorKind::ConnectionReset,
                    "Discord закрыл соединение",
                ))),
                Ok(_) => Ok(()),
                Err(RpcError::Io(ref e))
                    if matches!(
                        e.kind(),
                        io::ErrorKind::WouldBlock | io::ErrorKind::TimedOut
                    ) =>
                {
                    Ok(())
                }
                Err(e) => Err(e),
            }
        }
        #[cfg(not(unix))]
        {
            Ok(())
        }
    }
}

/// Standalone headless verification used by `vibecord --verify-rpc`.
pub fn verify_live_rpc(cfg: &ActivityConfig, keep_alive: bool) -> Result<VerifyRpcReport, RpcError> {
    let mut session = DiscordSession::connect(&cfg.client_id)?;
    let now = unix_now();
    let (resp, used_sdt) = session.set_activity(cfg, now)?;
    let socket_path = session.socket.path().to_string();
    let user = session.user.clone();
    let client_id = session.client_id.clone();

    let response_cmd = resp.get("cmd").and_then(Value::as_str).map(ToString::to_string);
    let data = resp.get("data");
    let details = data
        .and_then(|d| d.get("details"))
        .and_then(Value::as_str)
        .map(ToString::to_string);
    let state = data
        .and_then(|d| d.get("state"))
        .and_then(Value::as_str)
        .map(ToString::to_string);

    if !keep_alive {
        thread::sleep(Duration::from_millis(800));
        let _ = session.clear_activity();
    }

    Ok(VerifyRpcReport {
        socket_path,
        client_id,
        user,
        activity_accepted: extract_discord_error(&resp).is_none(),
        used_status_display_type: used_sdt,
        response_cmd,
        details,
        state,
    })
}

// ============================================================================
// Background Supervisor Manager
// ============================================================================

enum RpcCommand {
    Apply {
        config: Box<ActivityConfig>,
        reset_timer: bool,
    },
    ResetTimer,
    ForceReconnect {
        fallback_config: Option<Box<ActivityConfig>>,
    },
    Disconnect,
    Shutdown,
}

pub type StatusCallback = Arc<dyn Fn(RpcConnectionStatus) + Send + Sync>;
pub type LogCallback = Arc<dyn Fn(RpcLogEntry) + Send + Sync>;

pub struct RpcManager {
    tx: Sender<RpcCommand>,
    status: Arc<Mutex<RpcConnectionStatus>>,
    _worker: Option<JoinHandle<()>>,
}

impl RpcManager {
    pub fn new(on_status: StatusCallback, on_log: LogCallback) -> Self {
        let (tx, rx) = mpsc::channel();
        let status = Arc::new(Mutex::new(RpcConnectionStatus::Idle));
        let status_clone = Arc::clone(&status);

        let worker = thread::Builder::new()
            .name("vibecord-rpc-supervisor".to_string())
            .spawn(move || supervisor_loop(rx, status_clone, on_status, on_log))
            .ok();

        Self {
            tx,
            status,
            _worker: worker,
        }
    }

    pub fn apply(&self, config: ActivityConfig, reset_timer: bool) {
        let _ = self.tx.send(RpcCommand::Apply {
            config: Box::new(config),
            reset_timer,
        });
    }

    pub fn reset_timer(&self) {
        let _ = self.tx.send(RpcCommand::ResetTimer);
    }

    pub fn force_reconnect(&self, fallback_config: Option<ActivityConfig>) {
        let _ = self.tx.send(RpcCommand::ForceReconnect {
            fallback_config: fallback_config.map(Box::new),
        });
    }

    pub fn disconnect(&self) {
        let _ = self.tx.send(RpcCommand::Disconnect);
    }

    pub fn shutdown(&self) {
        let _ = self.tx.send(RpcCommand::Shutdown);
    }

    pub fn current_status(&self) -> RpcConnectionStatus {
        self.status
            .lock()
            .map(|s| s.clone())
            .unwrap_or(RpcConnectionStatus::Idle)
    }

    pub fn is_active(&self) -> bool {
        matches!(
            self.current_status(),
            RpcConnectionStatus::Connecting
                | RpcConnectionStatus::Connected { .. }
                | RpcConnectionStatus::Reconnecting { .. }
        )
    }
}

struct SupervisorState {
    session: Option<DiscordSession>,
    desired: Option<ActivityConfig>,
    session_start: u64,
    reconnect_attempt: u32,
    last_logged_error: Option<String>,
    status: Arc<Mutex<RpcConnectionStatus>>,
    on_status: StatusCallback,
    on_log: LogCallback,
}

impl SupervisorState {
    fn emit_log(&self, level: &str, message: impl Into<String>) {
        (self.on_log)(RpcLogEntry {
            timestamp_unix: unix_now(),
            level: level.to_string(),
            message: message.into(),
        });
    }

    fn update_status(&self, next: RpcConnectionStatus) {
        if let Ok(mut guard) = self.status.lock() {
            if *guard == next {
                return;
            }
            *guard = next.clone();
        }
        (self.on_status)(next);
    }

    fn log_reconnect_error(&mut self, err_msg: &str) {
        let changed = self.last_logged_error.as_deref() != Some(err_msg);
        if changed || self.reconnect_attempt <= 3 || self.reconnect_attempt.is_multiple_of(10) {
            self.last_logged_error = Some(err_msg.to_string());
            self.emit_log(
                "warn",
                format!(
                    "Ожидание Discord IPC (попытка #{}): {err_msg}",
                    self.reconnect_attempt
                ),
            );
        }
    }

    fn try_connect_and_apply(&mut self, cfg: &ActivityConfig) {
        let mut just_connected = false;
        if self.session.is_none() {
            match DiscordSession::connect(&cfg.client_id) {
                Ok(s) => {
                    let socket_path = s.socket.path().to_string();
                    let user_label = s
                        .user
                        .as_ref()
                        .map(|u| u.global_name.as_deref().unwrap_or(&u.username).to_string())
                        .unwrap_or_else(|| "неизвестно".to_string());
                    self.emit_log(
                        "ok",
                        format!(
                            "Подключено к Discord IPC: {socket_path} (аккаунт: {user_label}, App ID: {})",
                            s.client_id
                        ),
                    );
                    self.session = Some(s);
                    self.last_logged_error = None;
                    just_connected = true;
                }
                Err(RpcError::InvalidClientId) => {
                    let msg = RpcError::InvalidClientId.to_string();
                    self.emit_log("error", format!("Ошибка Client ID: {msg}"));
                    self.update_status(RpcConnectionStatus::Error { message: msg });
                    return;
                }
                Err(err) => {
                    let err_msg = err.to_string();
                    self.reconnect_attempt = self.reconnect_attempt.saturating_add(1);
                    self.log_reconnect_error(&err_msg);
                    self.update_status(RpcConnectionStatus::Reconnecting {
                        attempt: self.reconnect_attempt,
                        last_error: err_msg,
                    });
                    return;
                }
            }
        }

        let set_result = self
            .session
            .as_mut()
            .map(|active| active.set_activity(cfg, self.session_start));

        if let Some(result) = set_result {
            match result {
                Ok((_, used_sdt)) => {
                    self.reconnect_attempt = 0;
                    self.last_logged_error = None;
                    if !used_sdt {
                        self.emit_log(
                            "warn",
                            "Discord не принял status_display_type — применен режим совместимости",
                        );
                    }
                    let summary = sanitize_discord_text(&cfg.details, 64)
                        .or_else(|| sanitize_discord_text(&cfg.state, 64))
                        .unwrap_or_else(|| "без заголовка".to_string());
                    if just_connected {
                        self.emit_log(
                            "ok",
                            format!("Статус опубликован в Discord: «{summary}»"),
                        );
                    } else {
                        self.emit_log(
                            "info",
                            format!("Статус обновлен в Discord: «{summary}»"),
                        );
                    }

                    if let Some(active) = self.session.as_ref() {
                        self.update_status(RpcConnectionStatus::Connected {
                            user: active.user.clone(),
                            since_unix: self.session_start,
                            client_id: active.client_id.clone(),
                            socket_path: active.socket.path().to_string(),
                        });
                    }
                }
                Err(RpcError::DiscordRejected(msg)) => {
                    self.emit_log("error", format!("Discord отклонил статус: {msg}"));
                    self.update_status(RpcConnectionStatus::Error { message: msg });
                }
                Err(err) => {
                    let err_msg = err.to_string();
                    self.session = None;
                    self.reconnect_attempt = self.reconnect_attempt.saturating_add(1);
                    self.log_reconnect_error(&err_msg);
                    self.update_status(RpcConnectionStatus::Reconnecting {
                        attempt: self.reconnect_attempt,
                        last_error: err_msg,
                    });
                }
            }
        }
    }
}

/// Determine supervisor wakeup timeout:
/// - `None` when completely idle (`!has_session && !has_desired`), parking on `rx.recv()` with 0.00% CPU wakeups.
/// - `Some(2s)` when an IPC session is active (socket health check).
/// - `Some(4s)` when disconnected while an activity is desired (reconnect retry).
pub(crate) fn supervisor_poll_interval(has_session: bool, has_desired: bool) -> Option<Duration> {
    if has_session {
        Some(Duration::from_secs(2))
    } else if has_desired {
        Some(Duration::from_secs(4))
    } else {
        None
    }
}

fn supervisor_loop(
    rx: Receiver<RpcCommand>,
    status: Arc<Mutex<RpcConnectionStatus>>,
    on_status: StatusCallback,
    on_log: LogCallback,
) {
    let mut ctx = SupervisorState {
        session: None,
        desired: None,
        session_start: unix_now(),
        reconnect_attempt: 0,
        last_logged_error: None,
        status,
        on_status,
        on_log,
    };

    loop {
        let recv_event = match supervisor_poll_interval(
            ctx.session.is_some(),
            ctx.desired.is_some(),
        ) {
            Some(poll_timeout) => rx.recv_timeout(poll_timeout),
            None => rx.recv().map_err(|_| RecvTimeoutError::Disconnected),
        };

        match recv_event {
            Ok(RpcCommand::Apply {
                config,
                reset_timer,
            }) => {
                let config = *config;
                if reset_timer || ctx.desired.is_none() {
                    ctx.session_start = unix_now();
                }
                ctx.reconnect_attempt = 0;
                ctx.desired = Some(config.clone());

                // Re-handshake if client_id changed
                let needs_reconnect = match &ctx.session {
                    Some(s) => s.client_id != config.client_id.trim(),
                    None => true,
                };
                if needs_reconnect {
                    if let Some(mut old) = ctx.session.take() {
                        let _ = old.clear_activity();
                    }
                    ctx.emit_log(
                        "info",
                        format!("Подключение к Discord IPC (App ID: {})...", config.client_id.trim()),
                    );
                    ctx.update_status(RpcConnectionStatus::Connecting);
                }

                ctx.try_connect_and_apply(&config);
            }
            Ok(RpcCommand::ResetTimer) => {
                ctx.session_start = unix_now();
                ctx.emit_log("info", "Таймер статуса сброшен на 00:00");
                if let Some(cfg) = ctx.desired.clone() {
                    ctx.try_connect_and_apply(&cfg);
                }
            }
            Ok(RpcCommand::ForceReconnect { fallback_config }) => {
                ctx.emit_log("info", "Принудительное переподключение к Discord IPC...");
                ctx.session = None;
                ctx.reconnect_attempt = 0;
                ctx.last_logged_error = None;

                if ctx.desired.is_none() {
                    if let Some(fallback) = fallback_config {
                        ctx.session_start = unix_now();
                        ctx.desired = Some(*fallback);
                    }
                }

                if let Some(cfg) = ctx.desired.clone() {
                    ctx.update_status(RpcConnectionStatus::Connecting);
                    ctx.try_connect_and_apply(&cfg);
                } else {
                    ctx.update_status(RpcConnectionStatus::Idle);
                }
            }
            Ok(RpcCommand::Disconnect) => {
                ctx.desired = None;
                ctx.reconnect_attempt = 0;
                ctx.last_logged_error = None;
                if let Some(mut active) = ctx.session.take() {
                    let _ = active.clear_activity();
                }
                ctx.emit_log("info", "Статус Discord Rich Presence отключен");
                ctx.update_status(RpcConnectionStatus::Idle);
            }
            Ok(RpcCommand::Shutdown) | Err(RecvTimeoutError::Disconnected) => {
                if let Some(mut active) = ctx.session.take() {
                    let _ = active.clear_activity();
                }
                break;
            }
            Err(RecvTimeoutError::Timeout) => {
                if let Some(cfg) = ctx.desired.clone() {
                    if let Some(ref mut active) = ctx.session {
                        if let Err(err) = active.poll_health() {
                            let err_msg = err.to_string();
                            ctx.session = None;
                            ctx.reconnect_attempt = ctx.reconnect_attempt.saturating_add(1);
                            ctx.emit_log(
                                "warn",
                                format!("Соединение с Discord IPC прервано: {err_msg}"),
                            );
                            ctx.update_status(RpcConnectionStatus::Reconnecting {
                                attempt: ctx.reconnect_attempt,
                                last_error: err_msg,
                            });
                        }
                    } else {
                        ctx.try_connect_and_apply(&cfg);
                    }
                }
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::models::ActivityButton;
    use crate::presets::builtin_presets;
    use std::io::Cursor;

    #[test]
    fn ipc_frame_roundtrip_with_cyrillic_vibecode() {
        let payload = json!({
            "cmd": "SET_ACTIVITY",
            "args": {
                "pid": 1234,
                "activity": {
                    "details": "Вайбкожу",
                    "state": "Занимаюсь максимально тяжелой деятельностью по написанию \"сделай красиво\" в чат гпт"
                }
            }
        });
        let encoded = encode_ipc_frame(OPCODE_FRAME, &payload).expect("encode");
        let mut cursor = Cursor::new(encoded);
        let (op, decoded) = decode_ipc_frame(&mut cursor).expect("decode");
        assert_eq!(op, OPCODE_FRAME);
        assert_eq!(decoded, payload);
    }

    #[test]
    fn sanitize_handles_empty_single_char_and_utf16_limit() {
        assert_eq!(sanitize_discord_text("   ", 128), None);
        assert_eq!(sanitize_discord_text("?", 128), Some("? ".to_string()));

        let vibecode_desc =
            "Занимаюсь максимально тяжелой деятельностью по написанию \"сделай красиво\" в чат гпт";
        assert_eq!(
            sanitize_discord_text(vibecode_desc, 128),
            Some(vibecode_desc.to_string())
        );

        let long_cyrillic = "Я".repeat(150);
        let truncated = sanitize_discord_text(&long_cyrillic, 128).expect("truncated");
        assert_eq!(truncated.encode_utf16().count(), 128);
    }

    #[test]
    fn build_activity_omits_empty_fields_and_clamps_buttons() {
        let mut cfg = builtin_presets()[0].activity.clone();
        cfg.large_image = String::new();
        cfg.small_image = String::new();
        cfg.details = "  ".to_string();
        cfg.buttons = vec![
            ActivityButton {
                label: "Первый".to_string(),
                url: "https://example.com/1".to_string(),
            },
            ActivityButton {
                label: "Невалидный".to_string(),
                url: "ftp://bad.url".to_string(),
            },
            ActivityButton {
                label: "Второй".to_string(),
                url: "https://example.com/2".to_string(),
            },
            ActivityButton {
                label: "Третий лишний".to_string(),
                url: "https://example.com/3".to_string(),
            },
        ];

        let json_val = build_activity_json(&cfg, 1_700_000_000, 1_700_000_010, true, false);
        assert!(json_val.get("details").is_none());
        assert!(json_val.get("assets").is_none());
        assert_eq!(json_val["status_display_type"], 2);
        let btns = json_val["buttons"].as_array().expect("buttons array");
        assert_eq!(btns.len(), 2);
        assert_eq!(btns[0]["label"], "Первый");
        assert_eq!(btns[1]["label"], "Второй");
    }

    #[test]
    fn validates_discord_snowflake_client_id() {
        assert!(validate_client_id("1102935778570547282").is_ok());
        assert!(validate_client_id("abc").is_err());
        assert!(validate_client_id("12345").is_err());
    }

    #[test]
    fn build_activity_clamps_party_size_and_omits_when_disabled() {
        let mut cfg = builtin_presets()[0].activity.clone();

        // Disabled cases: (0, 0), (5, 0), (0, 5)
        for (size, max) in [(0, 0), (5, 0), (0, 5)] {
            cfg.party_size = size;
            cfg.party_max = max;
            let val = build_activity_json(&cfg, 1_700_000_000, 1_700_000_010, true, false);
            assert!(val.get("party").is_none(), "expected omitted for ({size}, {max})");
        }

        // User typed party_size > party_max (e.g. 5 of 3) -> auto-clamped to [5, 5]
        cfg.party_size = 5;
        cfg.party_max = 3;
        let v_clamped = build_activity_json(&cfg, 1_700_000_000, 1_700_000_010, true, false);
        assert_eq!(v_clamped["party"]["id"], "vibecord-party");
        assert_eq!(v_clamped["party"]["size"], json!([5, 5]));

        // Valid (1 of 5)
        cfg.party_size = 1;
        cfg.party_max = 5;
        let v_valid = build_activity_json(&cfg, 1_700_000_000, 1_700_000_010, true, false);
        assert_eq!(v_valid["party"]["id"], "vibecord-party");
        assert_eq!(v_valid["party"]["size"], json!([1, 5]));

        // Boundary (size == max)
        cfg.party_size = 4;
        cfg.party_max = 4;
        let v_full = build_activity_json(&cfg, 1_700_000_000, 1_700_000_010, true, false);
        assert_eq!(v_full["party"]["size"], json!([4, 4]));

        // Upper cap 1..=9999 for oversized inputs
        cfg.party_size = 15_000;
        cfg.party_max = 3;
        let v_cap1 = build_activity_json(&cfg, 1_700_000_000, 1_700_000_010, true, false);
        assert_eq!(v_cap1["party"]["size"], json!([9999, 9999]));

        cfg.party_size = 4;
        cfg.party_max = 50_000;
        let v_cap2 = build_activity_json(&cfg, 1_700_000_000, 1_700_000_010, true, false);
        assert_eq!(v_cap2["party"]["size"], json!([4, 9999]));
    }

    #[test]
    fn supervisor_uses_zero_wakeup_blocking_recv_when_idle() {
        assert_eq!(supervisor_poll_interval(false, false), None);
        assert_eq!(
            supervisor_poll_interval(false, true),
            Some(Duration::from_secs(4))
        );
        assert_eq!(
            supervisor_poll_interval(true, true),
            Some(Duration::from_secs(2))
        );
        assert_eq!(
            supervisor_poll_interval(true, false),
            Some(Duration::from_secs(2))
        );

        let manager = RpcManager::new(Arc::new(|_| {}), Arc::new(|_| {}));
        assert_eq!(manager.current_status(), RpcConnectionStatus::Idle);
        assert!(!manager.is_active());
        manager.disconnect();
        manager.shutdown();
    }
}
