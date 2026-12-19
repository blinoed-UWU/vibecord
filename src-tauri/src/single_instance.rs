use std::io::{BufRead, BufReader, ErrorKind, Write};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Arc, Mutex};
use std::thread::{self, JoinHandle};
use std::time::Duration;

#[cfg(unix)]
use std::os::unix::fs::{MetadataExt, PermissionsExt};
#[cfg(unix)]
use std::os::unix::net::{UnixListener, UnixStream};
#[cfg(unix)]
use std::path::{Path, PathBuf};

#[cfg(windows)]
use std::net::{TcpListener, TcpStream};

const SHOW_COMMAND: &str = "SHOW";

#[cfg(windows)]
const WINDOWS_SINGLE_INSTANCE_ADDR: &str = "127.0.0.1:47921";

pub enum SingleInstanceResult {
    Primary(SingleInstanceGuard),
    AlreadyRunning,
}

#[cfg(unix)]
struct GuardInner {
    listener: Option<UnixListener>,
    socket_path: Option<PathBuf>,
    socket_ino: Option<u64>,
    worker: Option<JoinHandle<()>>,
}

#[cfg(windows)]
struct GuardInner {
    listener: Option<TcpListener>,
    worker: Option<JoinHandle<()>>,
}

pub struct SingleInstanceGuard {
    inner: Mutex<GuardInner>,
    stop_flag: Arc<AtomicBool>,
}

impl SingleInstanceGuard {
    #[cfg(unix)]
    fn new_unix(listener: UnixListener, socket_path: PathBuf, socket_ino: Option<u64>) -> Self {
        Self {
            inner: Mutex::new(GuardInner {
                listener: Some(listener),
                socket_path: Some(socket_path),
                socket_ino,
                worker: None,
            }),
            stop_flag: Arc::new(AtomicBool::new(false)),
        }
    }

    #[cfg(windows)]
    fn new_tcp(listener: TcpListener) -> Self {
        Self {
            inner: Mutex::new(GuardInner {
                listener: Some(listener),
                worker: None,
            }),
            stop_flag: Arc::new(AtomicBool::new(false)),
        }
    }

    fn noop() -> Self {
        #[cfg(unix)]
        {
            Self {
                inner: Mutex::new(GuardInner {
                    listener: None,
                    socket_path: None,
                    socket_ino: None,
                    worker: None,
                }),
                stop_flag: Arc::new(AtomicBool::new(true)),
            }
        }
        #[cfg(windows)]
        {
            Self {
                inner: Mutex::new(GuardInner {
                    listener: None,
                    worker: None,
                }),
                stop_flag: Arc::new(AtomicBool::new(true)),
            }
        }
    }

    /// Spawn background listener thread that invokes `on_show` whenever a secondary
    /// VibeCord launch connects and sends `"SHOW"`.
    pub fn start_listener<F>(&self, on_show: F)
    where
        F: Fn() + Send + Sync + 'static,
    {
        let Ok(mut guard) = self.inner.lock() else {
            return;
        };
        let Some(listener) = guard.listener.take() else {
            return;
        };

        let stop = Arc::clone(&self.stop_flag);
        let handle = thread::Builder::new()
            .name("vibecord-single-instance".to_string())
            .spawn(move || {
                while !stop.load(Ordering::Relaxed) {
                    match listener.accept() {
                        Ok((stream, _)) => {
                            let _ = stream.set_nonblocking(false);
                            let _ = stream.set_read_timeout(Some(Duration::from_millis(500)));
                            let mut reader = BufReader::new(stream);
                            let mut line = String::new();
                            if reader.read_line(&mut line).is_ok() && line.trim() == SHOW_COMMAND {
                                on_show();
                            }
                        }
                        Err(err) if err.kind() == ErrorKind::WouldBlock => {
                            thread::sleep(Duration::from_millis(50));
                        }
                        Err(_) => {
                            thread::sleep(Duration::from_millis(100));
                        }
                    }
                }
            })
            .ok();

        guard.worker = handle;
    }

    /// Release the single-instance lock and clean up the socket file deterministically
    /// (verifying inode ownership on Unix) so an immediate restart can bind cleanly.
    pub fn release(&self) {
        self.stop_flag.store(true, Ordering::SeqCst);

        let (worker, socket_cleanup) = {
            let Ok(mut guard) = self.inner.lock() else {
                return;
            };
            guard.listener = None;
            let worker = guard.worker.take();
            #[cfg(unix)]
            let socket_cleanup = guard.socket_path.take().map(|p| (p, guard.socket_ino.take()));
            #[cfg(windows)]
            let socket_cleanup: Option<()> = None;
            (worker, socket_cleanup)
        };

        if let Some(handle) = worker {
            if handle.thread().id() != thread::current().id() {
                let _ = handle.join();
            }
        }

        #[cfg(unix)]
        if let Some((path, expected_ino)) = socket_cleanup {
            let should_remove = match (expected_ino, std::fs::symlink_metadata(&path)) {
                (Some(ino), Ok(meta)) => meta.ino() == ino,
                (None, Ok(_)) => true,
                (_, Err(_)) => false,
            };
            if should_remove {
                let _ = std::fs::remove_file(path);
            }
        }
        #[cfg(windows)]
        let _ = socket_cleanup;
    }
}

impl Drop for SingleInstanceGuard {
    fn drop(&mut self) {
        self.release();
    }
}

#[cfg(unix)]
pub fn default_socket_path() -> PathBuf {
    if let Ok(xdg) = std::env::var("XDG_RUNTIME_DIR") {
        let trimmed = xdg.trim();
        if !trimmed.is_empty() {
            return PathBuf::from(trimmed).join("vibecord-instance.sock");
        }
    }

    let uid = std::fs::metadata("/proc/self")
        .ok()
        .map(|meta| meta.uid().to_string())
        .or_else(|| {
            std::env::var("USER")
                .ok()
                .filter(|u| !u.trim().is_empty())
        })
        .unwrap_or_else(|| "0".to_string());

    PathBuf::from(format!("/tmp/vibecord-instance-{uid}.sock"))
}

#[cfg(unix)]
fn signal_existing_unix(path: &Path) -> bool {
    let Ok(mut stream) = UnixStream::connect(path) else {
        return false;
    };
    let _ = stream.set_write_timeout(Some(Duration::from_millis(500)));
    stream.write_all(b"SHOW\n").is_ok() && stream.flush().is_ok()
}

#[cfg(unix)]
fn bind_primary_unix(path: &Path) -> std::io::Result<SingleInstanceGuard> {
    let listener = UnixListener::bind(path)?;
    let _ = std::fs::set_permissions(path, std::fs::Permissions::from_mode(0o600));
    let _ = listener.set_nonblocking(true);
    let ino = std::fs::symlink_metadata(path).ok().map(|m| m.ino());
    Ok(SingleInstanceGuard::new_unix(
        listener,
        path.to_path_buf(),
        ino,
    ))
}

#[cfg(unix)]
pub fn acquire_at_path(path: &Path) -> SingleInstanceResult {
    if signal_existing_unix(path) {
        return SingleInstanceResult::AlreadyRunning;
    }

    if let Some(parent) = path.parent() {
        if !parent.as_os_str().is_empty() {
            let _ = std::fs::create_dir_all(parent);
        }
    }

    // Remove stale socket, leftover file, or broken symlink after an unclean exit
    if std::fs::symlink_metadata(path).is_ok() {
        let _ = std::fs::remove_file(path);
    }

    match bind_primary_unix(path) {
        Ok(guard) => SingleInstanceResult::Primary(guard),
        Err(err) if err.kind() == ErrorKind::AddrInUse => {
            if signal_existing_unix(path) {
                return SingleInstanceResult::AlreadyRunning;
            }
            // Previous owner exited in the race window; remove stale entry once and retry
            let _ = std::fs::remove_file(path);
            match bind_primary_unix(path) {
                Ok(guard) => SingleInstanceResult::Primary(guard),
                Err(retry_err) => {
                    eprintln!(
                        "Предупреждение: не удалось занять сокет единственного экземпляра {}: {retry_err}",
                        path.display()
                    );
                    SingleInstanceResult::Primary(SingleInstanceGuard::noop())
                }
            }
        }
        Err(err) => {
            eprintln!(
                "Предупреждение: не удалось создать сокет единственного экземпляра {}: {err}",
                path.display()
            );
            SingleInstanceResult::Primary(SingleInstanceGuard::noop())
        }
    }
}

#[cfg(windows)]
fn signal_existing_tcp(addr: &str) -> bool {
    let Ok(mut stream) = TcpStream::connect(addr) else {
        return false;
    };
    let _ = stream.set_write_timeout(Some(Duration::from_millis(500)));
    stream.write_all(b"SHOW\n").is_ok() && stream.flush().is_ok()
}

#[cfg(windows)]
pub fn acquire_at_addr(addr: &str) -> SingleInstanceResult {
    match TcpListener::bind(addr) {
        Ok(listener) => {
            let _ = listener.set_nonblocking(true);
            SingleInstanceResult::Primary(SingleInstanceGuard::new_tcp(listener))
        }
        Err(_) => {
            if signal_existing_tcp(addr) {
                SingleInstanceResult::AlreadyRunning
            } else {
                SingleInstanceResult::Primary(SingleInstanceGuard::noop())
            }
        }
    }
}

/// Acquire the platform single-instance lock.
/// Returns `SingleInstanceResult::AlreadyRunning` after signaling the running
/// primary window to focus itself if VibeCord is already active.
pub fn acquire() -> SingleInstanceResult {
    #[cfg(unix)]
    {
        let path = default_socket_path();
        acquire_at_path(&path)
    }
    #[cfg(windows)]
    {
        acquire_at_addr(WINDOWS_SINGLE_INSTANCE_ADDR)
    }
}

#[cfg(all(test, unix))]
mod tests {
    use super::*;
    use std::sync::atomic::AtomicUsize;
    use tempfile::tempdir;

    #[test]
    fn primary_acquires_socket_and_secondary_triggers_show_callback() {
        let dir = tempdir().expect("tempdir");
        let sock_path = dir.path().join("vibecord-test.sock");

        let guard = match acquire_at_path(&sock_path) {
            SingleInstanceResult::Primary(g) => g,
            SingleInstanceResult::AlreadyRunning => panic!("first instance must be primary"),
        };

        let show_count = Arc::new(AtomicUsize::new(0));
        let show_count_clone = Arc::clone(&show_count);
        guard.start_listener(move || {
            show_count_clone.fetch_add(1, Ordering::SeqCst);
        });

        // Second launch must detect running primary and send SHOW
        assert!(matches!(
            acquire_at_path(&sock_path),
            SingleInstanceResult::AlreadyRunning
        ));

        // Wait up to 1s for background thread to observe SHOW
        for _ in 0..40 {
            if show_count.load(Ordering::SeqCst) > 0 {
                break;
            }
            thread::sleep(Duration::from_millis(25));
        }
        assert_eq!(show_count.load(Ordering::SeqCst), 1);

        // Release cleans up socket so a subsequent primary launch succeeds
        guard.release();
        assert!(!sock_path.exists());

        let guard2 = match acquire_at_path(&sock_path) {
            SingleInstanceResult::Primary(g) => g,
            SingleInstanceResult::AlreadyRunning => {
                panic!("launch after release must become primary")
            }
        };

        // Dropping old released guard must NOT unlink guard2's newly bound socket
        drop(guard);
        assert!(sock_path.exists());
        assert!(matches!(
            acquire_at_path(&sock_path),
            SingleInstanceResult::AlreadyRunning
        ));

        guard2.release();
        assert!(!sock_path.exists());
    }

    #[test]
    fn cleans_up_stale_socket_and_broken_symlink_deterministically() {
        let dir = tempdir().expect("tempdir");
        let sock_path = dir.path().join("nested").join("stale.sock");
        std::fs::create_dir_all(sock_path.parent().expect("parent")).expect("mkdir");

        // 1. Stale Unix socket left behind by SIGKILL
        {
            let _stale = UnixListener::bind(&sock_path).expect("bind stale");
        }
        assert!(sock_path.exists());

        let guard = match acquire_at_path(&sock_path) {
            SingleInstanceResult::Primary(g) => g,
            SingleInstanceResult::AlreadyRunning => {
                panic!("stale socket must be replaced by new primary")
            }
        };
        guard.release();
        assert!(!sock_path.exists());

        // 2. Broken symlink at socket path (path.exists() == false, symlink_metadata.is_ok() == true)
        std::os::unix::fs::symlink("/nonexistent/vibecord-dangling", &sock_path)
            .expect("create broken symlink");
        assert!(!sock_path.exists());
        assert!(std::fs::symlink_metadata(&sock_path).is_ok());

        let guard_after_symlink = match acquire_at_path(&sock_path) {
            SingleInstanceResult::Primary(g) => g,
            SingleInstanceResult::AlreadyRunning => {
                panic!("broken symlink must be cleaned and replaced by primary")
            }
        };
        guard_after_symlink.release();
        assert!(std::fs::symlink_metadata(&sock_path).is_err());
    }
}
