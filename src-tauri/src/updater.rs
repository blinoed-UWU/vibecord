use std::fs;
use std::path::{Path, PathBuf};
use std::time::Duration;

use anyhow::{bail, Context, Result};
use futures_util::StreamExt;
use semver::Version;
use serde::Deserialize;
use sha2::{Digest, Sha256};
use tokio::io::AsyncWriteExt;
use uuid::Uuid;

use crate::http_client::shared_http_client;
use crate::models::{UpdateCheckResult, UpdateProgressEvent};

pub const GITHUB_REPO: &str = "blinoed-UWU/vibecord";
pub const DEFAULT_RELEASES_API_URL: &str =
    "https://api.github.com/repos/blinoed-UWU/vibecord/releases/latest";

#[derive(Debug, Clone, Deserialize)]
pub struct GitHubReleaseAsset {
    pub name: String,
    pub browser_download_url: String,
    pub size: u64,
}

#[derive(Debug, Clone, Deserialize)]
struct GitHubRelease {
    tag_name: String,
    name: Option<String>,
    body: Option<String>,
    published_at: Option<String>,
    html_url: String,
    assets: Vec<GitHubReleaseAsset>,
}

/// RAII guard that deterministically removes a temporary file on scope exit
/// (including early `?` errors, panics, or cancelled async futures) unless disarmed.
struct TempFileGuard(Option<PathBuf>);

impl TempFileGuard {
    fn new(path: PathBuf) -> Self {
        Self(Some(path))
    }

    fn disarm(&mut self) {
        self.0 = None;
    }
}

impl Drop for TempFileGuard {
    fn drop(&mut self) {
        if let Some(path) = self.0.take() {
            let _ = fs::remove_file(path);
        }
    }
}

/// RAII guard that deterministically removes a temporary staging directory on scope exit.
struct TempDirGuard(Option<PathBuf>);

impl TempDirGuard {
    fn new(path: PathBuf) -> Self {
        Self(Some(path))
    }
}

impl Drop for TempDirGuard {
    fn drop(&mut self) {
        if let Some(path) = self.0.take() {
            let _ = fs::remove_dir_all(path);
        }
    }
}

pub fn releases_api_url() -> String {
    std::env::var("VIBECORD_RELEASES_API_URL")
        .ok()
        .filter(|s| !s.trim().is_empty())
        .unwrap_or_else(|| DEFAULT_RELEASES_API_URL.to_string())
}

/// Remove stale `<exe>.old` and any leftover `.vibecord-update-*.tmp` / `.vibecord-perm-check-*`
/// / `.vibecord-extract-*` artifacts from an interrupted previous update.
pub fn cleanup_stale_backup() {
    if let Ok(exe) = std::env::current_exe() {
        let backup = backup_path_for(&exe);
        cleanup_stale_update_artifacts_in_dir(
            exe.parent().unwrap_or_else(|| Path::new("")),
            Some(&backup),
        );
    }
}

pub fn cleanup_stale_update_artifacts_in_dir(dir: &Path, exe_backup: Option<&Path>) {
    if let Some(backup) = exe_backup {
        if backup.exists() {
            if backup.is_dir() {
                let _ = fs::remove_dir_all(backup);
            } else {
                let _ = fs::remove_file(backup);
            }
        }
    }

    if dir.as_os_str().is_empty() || !dir.is_dir() {
        return;
    }

    let Ok(entries) = fs::read_dir(dir) else {
        return;
    };
    for entry in entries.filter_map(Result::ok) {
        let path = entry.path();
        let Some(name) = path.file_name().and_then(|n| n.to_str()) else {
            continue;
        };
        if (name.starts_with(".vibecord-update-") && name.ends_with(".tmp"))
            || name.starts_with(".vibecord-perm-check-")
        {
            let _ = fs::remove_file(&path);
        } else if name.starts_with(".vibecord-extract-") {
            let _ = fs::remove_dir_all(&path);
        }
    }
}

fn backup_path_for(target: &Path) -> PathBuf {
    let mut name = target
        .file_name()
        .map(|n| n.to_os_string())
        .unwrap_or_default();
    name.push(".old");
    target.with_file_name(name)
}

pub fn normalize_semver(raw: &str) -> Result<Version> {
    let cleaned = raw.trim().trim_start_matches(['v', 'V']);
    Version::parse(cleaned).with_context(|| format!("некорректная версия semver: {raw}"))
}

pub fn select_asset_for_platform<'a>(
    assets: &'a [GitHubReleaseAsset],
    os: &str,
    arch: &str,
    is_appimage: bool,
) -> Option<&'a GitHubReleaseAsset> {
    let candidates: Vec<String> = match (os, arch) {
        ("linux", a) if is_appimage => vec![
            format!("vibecord-linux-{a}.AppImage"),
            format!("vibecord-linux-{a}"),
        ],
        ("linux", a) => vec![
            format!("vibecord-linux-{a}"),
            format!("vibecord-linux-{a}.AppImage"),
        ],
        ("windows", a) => vec![format!("vibecord-windows-{a}.exe")],
        ("macos", a) => vec![
            format!("vibecord-macos-{a}.app.tar.gz"),
            format!("vibecord-macos-{a}"),
        ],
        _ => vec![],
    };

    for expected in &candidates {
        if let Some(found) = assets.iter().find(|a| a.name == *expected) {
            return Some(found);
        }
    }

    // Fallback case-insensitive suffix match for AppImage on Linux
    if os == "linux" && is_appimage {
        if let Some(found) = assets
            .iter()
            .find(|a| a.name.to_ascii_lowercase().ends_with(".appimage"))
        {
            return Some(found);
        }
    }

    None
}

pub fn parse_checksum_for_asset(checksums_body: &str, asset_name: &str) -> Option<String> {
    for line in checksums_body.lines() {
        let trimmed = line.trim();
        if trimmed.is_empty() || trimmed.starts_with('#') {
            continue;
        }
        let mut parts = trimmed.split_whitespace();
        let hash = parts.next()?;
        let file = parts.next()?.trim_start_matches('*');
        let file_base = Path::new(file)
            .file_name()
            .and_then(|n| n.to_str())
            .unwrap_or(file);
        if file_base == asset_name
            && hash.len() == 64
            && hash.chars().all(|c| c.is_ascii_hexdigit())
        {
            return Some(hash.to_ascii_lowercase());
        }
    }
    None
}

pub fn resolve_update_target_path() -> Result<(PathBuf, bool)> {
    #[cfg(target_os = "linux")]
    {
        if let Some(appimage) = std::env::var_os("APPIMAGE") {
            let p = PathBuf::from(appimage);
            if p.exists() {
                return Ok((p, true));
            }
        }
    }
    let exe = std::env::current_exe().context("не удалось определить путь к текущему файлу")?;
    Ok((exe, false))
}

fn check_directory_writable(target: &Path) -> Result<(), String> {
    let parent = target
        .parent()
        .ok_or_else(|| "не удалось определить родительскую директорию программы".to_string())?;
    let probe = parent.join(format!(".vibecord-perm-check-{}", Uuid::new_v4()));
    let _probe_guard = TempFileGuard::new(probe.clone());
    match fs::File::create(&probe) {
        Ok(_) => Ok(()),
        Err(_) => Err(format!(
            "Нет прав на запись в {}. Установите VibeCord в пользовательскую папку (например, ~/.local/bin/vibecord) или обновите вручную.",
            parent.display()
        )),
    }
}

pub async fn check_for_updates(current_version_override: Option<&str>) -> Result<UpdateCheckResult> {
    let api_url = releases_api_url();
    let (_, is_appimage) = resolve_update_target_path().unwrap_or_else(|_| (PathBuf::new(), false));
    check_for_updates_from_url(
        &api_url,
        current_version_override.unwrap_or(env!("CARGO_PKG_VERSION")),
        std::env::consts::OS,
        std::env::consts::ARCH,
        is_appimage,
        None,
    )
    .await
}

pub async fn check_for_updates_from_url(
    api_url: &str,
    current_ver_str: &str,
    os: &str,
    arch: &str,
    is_appimage: bool,
    target_override: Option<&Path>,
) -> Result<UpdateCheckResult> {
    let current_ver = normalize_semver(current_ver_str)?;
    let client = shared_http_client()?;

    let resp = client
        .get(api_url)
        .header(reqwest::header::USER_AGENT, format!("VibeCord/{current_ver}"))
        .header("Accept", "application/vnd.github+json")
        .timeout(Duration::from_secs(15))
        .send()
        .await
        .context("не удалось подключиться к GitHub для проверки обновлений")?;

    if resp.status() == reqwest::StatusCode::NOT_FOUND {
        return Ok(UpdateCheckResult {
            current_version: current_ver.to_string(),
            latest_version: current_ver.to_string(),
            update_available: false,
            release_name: format!("v{current_ver}"),
            release_notes: "Релизы пока не опубликованы.".to_string(),
            published_at: None,
            html_url: format!("https://github.com/{GITHUB_REPO}/releases"),
            asset_name: None,
            asset_url: None,
            asset_size: None,
            checksums_url: None,
            can_self_update: false,
            self_update_hint: None,
        });
    }

    if !resp.status().is_success() {
        bail!("GitHub API вернул HTTP {}", resp.status());
    }

    let release: GitHubRelease = resp
        .json()
        .await
        .context("не удалось разобрать ответ GitHub Releases API")?;

    let latest_ver = normalize_semver(&release.tag_name)?;
    let update_available = latest_ver > current_ver;

    let selected_asset = select_asset_for_platform(&release.assets, os, arch, is_appimage);
    let checksums_url = release
        .assets
        .iter()
        .find(|a| a.name == "checksums.txt")
        .map(|a| a.browser_download_url.clone());

    let (can_self_update, self_update_hint) = if selected_asset.is_none() {
        (
            false,
            Some(format!(
                "В релизе пока нет готовой сборки для {os}/{arch}."
            )),
        )
    } else if let Some(target) = target_override {
        match check_directory_writable(target) {
            Ok(()) => (true, None),
            Err(hint) => (false, Some(hint)),
        }
    } else if let Ok((target, _)) = resolve_update_target_path() {
        match check_directory_writable(&target) {
            Ok(()) => (true, None),
            Err(hint) => (false, Some(hint)),
        }
    } else {
        (
            false,
            Some("Не удалось определить путь к исполняемому файлу.".to_string()),
        )
    };

    Ok(UpdateCheckResult {
        current_version: current_ver.to_string(),
        latest_version: latest_ver.to_string(),
        update_available,
        release_name: release
            .name
            .filter(|s| !s.trim().is_empty())
            .unwrap_or_else(|| release.tag_name.clone()),
        release_notes: release.body.unwrap_or_default(),
        published_at: release.published_at,
        html_url: release.html_url,
        asset_name: selected_asset.map(|a| a.name.clone()),
        asset_url: selected_asset.map(|a| a.browser_download_url.clone()),
        asset_size: selected_asset.map(|a| a.size),
        checksums_url,
        can_self_update,
        self_update_hint,
    })
}

pub async fn download_and_install_update<F>(
    info: &UpdateCheckResult,
    target_exe_override: Option<&Path>,
    mut on_progress: F,
) -> Result<PathBuf>
where
    F: FnMut(UpdateProgressEvent),
{
    let asset_url = info
        .asset_url
        .as_deref()
        .context("в релизе отсутствует файл обновления для вашей платформы")?;
    let asset_name = info
        .asset_name
        .as_deref()
        .context("отсутствует имя файла обновления")?;

    let target_path = match target_exe_override {
        Some(p) => p.to_path_buf(),
        None => resolve_update_target_path()?.0,
    };

    if let Err(msg) = check_directory_writable(&target_path) {
        bail!("{msg}");
    }

    let parent_dir = target_path
        .parent()
        .context("некорректный путь целевого файла")?;

    let client = shared_http_client()?;

    // Optional SHA-256 checksum lookup
    let expected_sha256 = if let Some(ref csum_url) = info.checksums_url {
        on_progress(UpdateProgressEvent {
            stage: "verifying".to_string(),
            downloaded_bytes: 0,
            total_bytes: info.asset_size,
            percent: 0,
            message: "Загрузка контрольных сумм SHA-256...".to_string(),
        });
        if let Ok(resp) = client
            .get(csum_url)
            .timeout(Duration::from_secs(15))
            .send()
            .await
        {
            if resp.status().is_success() {
                if let Ok(text) = resp.text().await {
                    parse_checksum_for_asset(&text, asset_name)
                } else {
                    None
                }
            } else {
                None
            }
        } else {
            None
        }
    } else {
        None
    };

    on_progress(UpdateProgressEvent {
        stage: "downloading".to_string(),
        downloaded_bytes: 0,
        total_bytes: info.asset_size,
        percent: 0,
        message: format!("Скачивание {asset_name}..."),
    });

    let response = client
        .get(asset_url)
        .timeout(Duration::from_secs(300))
        .send()
        .await
        .with_context(|| format!("не удалось скачать {asset_name}"))?;

    if !response.status().is_success() {
        bail!("ошибка скачивания обновления: HTTP {}", response.status());
    }

    let total_bytes = response.content_length().or(info.asset_size);
    let tmp_path = parent_dir.join(format!(".vibecord-update-{}.tmp", Uuid::new_v4()));
    let mut tmp_guard = TempFileGuard::new(tmp_path.clone());

    let mut file = tokio::fs::File::create(&tmp_path)
        .await
        .with_context(|| format!("не удалось создать временный файл {}", tmp_path.display()))?;

    let mut hasher = Sha256::new();
    let mut downloaded: u64 = 0;
    let mut last_reported_pct: u8 = 0;
    let mut stream = response.bytes_stream();

    while let Some(chunk) = stream.next().await {
        let data = chunk.context("ошибка чтения потока загрузки")?;
        hasher.update(&data);
        file.write_all(&data)
            .await
            .context("ошибка записи обновления на диск")?;
        downloaded += data.len() as u64;

        let pct = total_bytes
            .filter(|&t| t > 0)
            .map(|t| ((downloaded.saturating_mul(100)) / t).min(100) as u8)
            .unwrap_or(0);

        if pct >= last_reported_pct.saturating_add(2) || pct == 100 {
            last_reported_pct = pct;
            on_progress(UpdateProgressEvent {
                stage: "downloading".to_string(),
                downloaded_bytes: downloaded,
                total_bytes,
                percent: pct,
                message: format!("Скачивание {asset_name} ({pct}%)..."),
            });
        }
    }
    file.flush().await.context("ошибка сброса буфера файла")?;
    file.sync_all()
        .await
        .context("ошибка синхронизации файла на диск")?;
    drop(file);

    // Verify SHA-256 digest if checksums.txt provided one
    let actual_sha256 = format!("{:x}", hasher.finalize());
    if let Some(ref expected) = expected_sha256 {
        on_progress(UpdateProgressEvent {
            stage: "verifying".to_string(),
            downloaded_bytes: downloaded,
            total_bytes,
            percent: 100,
            message: "Проверка целостности SHA-256...".to_string(),
        });
        if &actual_sha256 != expected {
            bail!(
                "контрольная сумма SHA-256 не совпала! Ожидалось {expected}, получено {actual_sha256}"
            );
        }
    }

    on_progress(UpdateProgressEvent {
        stage: "installing".to_string(),
        downloaded_bytes: downloaded,
        total_bytes,
        percent: 100,
        message: "Установка обновления...".to_string(),
    });

    if asset_name.ends_with(".app.tar.gz") {
        install_macos_app_bundle(&tmp_path, &target_path)?;
    } else {
        install_single_binary(&tmp_path, &target_path)?;
        tmp_guard.disarm();
    }

    on_progress(UpdateProgressEvent {
        stage: "ready_to_restart".to_string(),
        downloaded_bytes: downloaded,
        total_bytes,
        percent: 100,
        message: format!(
            "Версия v{} установлена! Готово к перезапуску.",
            info.latest_version
        ),
    });

    Ok(target_path)
}

fn install_single_binary(tmp_path: &Path, target_path: &Path) -> Result<()> {
    #[cfg(unix)]
    {
        use std::os::unix::fs::PermissionsExt;
        fs::set_permissions(tmp_path, fs::Permissions::from_mode(0o755))
            .context("не удалось выставить права на исполнение для обновления")?;
        // POSIX atomic rename safely replaces a running binary without ETXTBSY
        fs::rename(tmp_path, target_path).with_context(|| {
            format!(
                "не удалось заменить исполняемый файл {}",
                target_path.display()
            )
        })?;
    }

    #[cfg(windows)]
    {
        let backup = backup_path_for(target_path);
        if backup.exists() {
            let _ = fs::remove_file(&backup);
        }
        // Windows allows renaming a currently executing .exe, then moving the new .exe into place
        if target_path.exists() {
            fs::rename(target_path, &backup)
                .context("не удалось переименовать текущий .exe перед обновлением")?;
        }
        if let Err(err) = fs::rename(tmp_path, target_path) {
            // Roll back on failure; TempFileGuard cleans tmp_path automatically
            if backup.exists() {
                let _ = fs::rename(&backup, target_path);
            }
            return Err(err).context("не удалось переместить новый .exe на место текущего");
        }
    }

    Ok(())
}

fn install_macos_app_bundle(archive_path: &Path, target_exe: &Path) -> Result<()> {
    // Locate enclosing *.app bundle if running inside VibeCord.app/Contents/MacOS/vibecord
    let app_bundle = target_exe
        .ancestors()
        .find(|p| p.extension().and_then(|e| e.to_str()) == Some("app"))
        .map(Path::to_path_buf);

    let Some(bundle_path) = app_bundle else {
        bail!("автообновление .app.tar.gz поддерживается при запуске из VibeCord.app");
    };

    let parent = bundle_path
        .parent()
        .context("не удалось определить директорию .app бандла")?;
    let staging = parent.join(format!(".vibecord-extract-{}", Uuid::new_v4()));
    let _staging_guard = TempDirGuard::new(staging.clone());
    fs::create_dir_all(&staging).context("не удалось создать временную директорию распаковки")?;

    let tar_gz = fs::File::open(archive_path).context("не удалось открыть архив обновления")?;
    let dec = flate2::read::GzDecoder::new(tar_gz);
    let mut archive = tar::Archive::new(dec);
    archive
        .unpack(&staging)
        .context("ошибка распаковки .app.tar.gz")?;

    let extracted_app = fs::read_dir(&staging)?
        .filter_map(Result::ok)
        .map(|e| e.path())
        .find(|p| p.extension().and_then(|e| e.to_str()) == Some("app"))
        .context("внутри архива не найден .app пакет")?;

    let _ = fs::remove_file(archive_path);

    let backup = backup_path_for(&bundle_path);
    if backup.exists() {
        let _ = fs::remove_dir_all(&backup);
    }

    fs::rename(&bundle_path, &backup).context("не удалось создать резервную копию .app")?;
    if let Err(err) = fs::rename(&extracted_app, &bundle_path) {
        let _ = fs::rename(&backup, &bundle_path);
        return Err(err).context("не удалось заменить .app пакет");
    }

    let _ = fs::remove_dir_all(&backup);
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::io::{Read, Write};
    use std::net::TcpListener;
    use tempfile::tempdir;

    #[test]
    fn parses_semver_and_selects_platform_assets() {
        assert_eq!(normalize_semver("v1.2.3").unwrap(), Version::new(1, 2, 3));
        assert!(normalize_semver("v1.0.1").unwrap() > normalize_semver("1.0.0").unwrap());

        let assets = vec![
            GitHubReleaseAsset {
                name: "vibecord-linux-x86_64".to_string(),
                browser_download_url: "https://example.com/linux".to_string(),
                size: 100,
            },
            GitHubReleaseAsset {
                name: "vibecord-linux-x86_64.AppImage".to_string(),
                browser_download_url: "https://example.com/appimage".to_string(),
                size: 200,
            },
            GitHubReleaseAsset {
                name: "vibecord-windows-x86_64.exe".to_string(),
                browser_download_url: "https://example.com/win.exe".to_string(),
                size: 300,
            },
            GitHubReleaseAsset {
                name: "vibecord-macos-aarch64.app.tar.gz".to_string(),
                browser_download_url: "https://example.com/mac.tar.gz".to_string(),
                size: 400,
            },
        ];

        assert_eq!(
            select_asset_for_platform(&assets, "linux", "x86_64", false)
                .unwrap()
                .name,
            "vibecord-linux-x86_64"
        );
        assert_eq!(
            select_asset_for_platform(&assets, "linux", "x86_64", true)
                .unwrap()
                .name,
            "vibecord-linux-x86_64.AppImage"
        );
        assert_eq!(
            select_asset_for_platform(&assets, "windows", "x86_64", false)
                .unwrap()
                .name,
            "vibecord-windows-x86_64.exe"
        );
        assert_eq!(
            select_asset_for_platform(&assets, "macos", "aarch64", false)
                .unwrap()
                .name,
            "vibecord-macos-aarch64.app.tar.gz"
        );
    }

    #[test]
    fn extracts_sha256_from_checksums_file() {
        let body = "\
e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855  vibecord-linux-x86_64
0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef  *vibecord-windows-x86_64.exe
";
        assert_eq!(
            parse_checksum_for_asset(body, "vibecord-linux-x86_64").as_deref(),
            Some("e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855")
        );
        assert_eq!(
            parse_checksum_for_asset(body, "vibecord-windows-x86_64.exe").as_deref(),
            Some("0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef")
        );
    }

    #[tokio::test]
    async fn end_to_end_self_update_verifies_sha256_and_replaces_binary() {
        let new_binary_bytes = b"#!/bin/sh\necho 'vibecord 2.1.0'\n".to_vec();
        let sha_hex = format!("{:x}", Sha256::digest(&new_binary_bytes));
        let asset_name = format!("vibecord-{}-{}", std::env::consts::OS, std::env::consts::ARCH);
        let checksums_body = format!("{sha_hex}  {asset_name}\n");

        let listener = TcpListener::bind("127.0.0.1:0").expect("bind mock server");
        let addr = listener.local_addr().expect("local addr");
        let base_url = format!("http://{addr}");

        let release_json = serde_json::json!({
            "tag_name": "v2.1.0",
            "name": "VibeCord v2.1.0",
            "body": "Performance & Limit-Bug release",
            "published_at": "2026-12-19T20:00:00Z",
            "html_url": "https://github.com/blinoed-UWU/vibecord/releases/tag/v2.1.0",
            "assets": [
                {
                    "name": asset_name,
                    "browser_download_url": format!("{base_url}/download/bin"),
                    "size": new_binary_bytes.len()
                },
                {
                    "name": "checksums.txt",
                    "browser_download_url": format!("{base_url}/download/checksums.txt"),
                    "size": checksums_body.len()
                }
            ]
        })
        .to_string();

        let bin_clone = new_binary_bytes.clone();
        let csum_clone = checksums_body.clone();
        let server_handle = std::thread::spawn(move || {
            for _ in 0..3 {
                if let Ok((mut stream, _)) = listener.accept() {
                    let mut req_buf = [0u8; 2048];
                    let n = stream.read(&mut req_buf).unwrap_or(0);
                    let req = String::from_utf8_lossy(&req_buf[..n]);
                    let first_line = req.lines().next().unwrap_or("");
                    let (content_type, body): (&str, Vec<u8>) = if first_line.contains("/latest") {
                        ("application/json", release_json.as_bytes().to_vec())
                    } else if first_line.contains("/checksums.txt") {
                        ("text/plain", csum_clone.as_bytes().to_vec())
                    } else {
                        ("application/octet-stream", bin_clone.clone())
                    };
                    let header = format!(
                        "HTTP/1.1 200 OK\r\nContent-Type: {content_type}\r\nContent-Length: {}\r\nConnection: close\r\n\r\n",
                        body.len()
                    );
                    let _ = stream.write_all(header.as_bytes());
                    let _ = stream.write_all(&body);
                    let _ = stream.flush();
                }
            }
        });

        let dir = tempdir().expect("tempdir");
        let fake_exe = dir.path().join("vibecord");
        fs::write(&fake_exe, b"old-binary-2.0.0").expect("write fake old binary");

        let info = check_for_updates_from_url(
            &format!("{base_url}/latest"),
            "2.0.0",
            std::env::consts::OS,
            std::env::consts::ARCH,
            false,
            Some(&fake_exe),
        )
        .await
        .expect("check update");

        assert!(info.update_available);
        assert_eq!(info.latest_version, "2.1.0");
        assert!(info.can_self_update);

        let mut stages = Vec::new();
        download_and_install_update(&info, Some(&fake_exe), |ev| {
            stages.push(ev.stage);
        })
        .await
        .expect("install update");

        let updated_bytes = fs::read(&fake_exe).expect("read updated binary");
        assert_eq!(updated_bytes, new_binary_bytes);
        assert!(stages.iter().any(|s| s == "ready_to_restart"));

        // Verify zero leftover temp files remain in directory
        let remaining_entries: Vec<String> = fs::read_dir(dir.path())
            .expect("read dir")
            .filter_map(Result::ok)
            .filter_map(|e| e.file_name().into_string().ok())
            .collect();
        assert_eq!(remaining_entries, vec!["vibecord".to_string()]);

        let _ = server_handle.join();
    }

    #[tokio::test]
    async fn cleans_up_temp_file_on_sha256_mismatch_and_removes_stale_artifacts() {
        let dir = tempdir().expect("tempdir");
        let fake_exe = dir.path().join("vibecord");
        let backup_exe = dir.path().join("vibecord.old");
        let stale_tmp = dir.path().join(".vibecord-update-stale123.tmp");
        let stale_perm = dir.path().join(".vibecord-perm-check-stale456");
        let stale_extract = dir.path().join(".vibecord-extract-stale789");

        fs::write(&fake_exe, b"intact-binary").expect("write fake exe");
        fs::write(&backup_exe, b"old-backup").expect("write old backup");
        fs::write(&stale_tmp, b"partial-tmp").expect("write stale tmp");
        fs::write(&stale_perm, b"").expect("write stale perm");
        fs::create_dir_all(&stale_extract).expect("create stale extract dir");

        cleanup_stale_update_artifacts_in_dir(dir.path(), Some(&backup_exe));
        assert!(fake_exe.exists());
        assert!(!backup_exe.exists());
        assert!(!stale_tmp.exists());
        assert!(!stale_perm.exists());
        assert!(!stale_extract.exists());

        // Now verify RAII TempFileGuard deletes downloaded .tmp on SHA-256 mismatch
        let asset_name = format!("vibecord-{}-{}", std::env::consts::OS, std::env::consts::ARCH);
        let wrong_checksums = format!("{}  {asset_name}\n", "0".repeat(64));
        let listener = TcpListener::bind("127.0.0.1:0").expect("bind mismatch mock");
        let addr = listener.local_addr().expect("addr");
        let base_url = format!("http://{addr}");

        let server_handle = std::thread::spawn(move || {
            for _ in 0..2 {
                if let Ok((mut stream, _)) = listener.accept() {
                    let mut req_buf = [0u8; 2048];
                    let n = stream.read(&mut req_buf).unwrap_or(0);
                    let req = String::from_utf8_lossy(&req_buf[..n]);
                    let first_line = req.lines().next().unwrap_or("");
                    let body: Vec<u8> = if first_line.contains("/checksums.txt") {
                        wrong_checksums.as_bytes().to_vec()
                    } else {
                        b"tampered-payload".to_vec()
                    };
                    let header = format!(
                        "HTTP/1.1 200 OK\r\nContent-Length: {}\r\nConnection: close\r\n\r\n",
                        body.len()
                    );
                    let _ = stream.write_all(header.as_bytes());
                    let _ = stream.write_all(&body);
                    let _ = stream.flush();
                }
            }
        });

        let info = UpdateCheckResult {
            current_version: "2.0.0".to_string(),
            latest_version: "2.1.0".to_string(),
            update_available: true,
            release_name: "v2.1.0".to_string(),
            release_notes: String::new(),
            published_at: None,
            html_url: "https://example.com".to_string(),
            asset_name: Some(asset_name),
            asset_url: Some(format!("{base_url}/download/bin")),
            asset_size: Some(16),
            checksums_url: Some(format!("{base_url}/download/checksums.txt")),
            can_self_update: true,
            self_update_hint: None,
        };

        let res = download_and_install_update(&info, Some(&fake_exe), |_| {}).await;
        assert!(res.is_err());
        assert_eq!(fs::read(&fake_exe).expect("read intact exe"), b"intact-binary");

        let entries: Vec<String> = fs::read_dir(dir.path())
            .expect("read dir")
            .filter_map(Result::ok)
            .filter_map(|e| e.file_name().into_string().ok())
            .collect();
        assert_eq!(entries, vec!["vibecord".to_string()]);

        let _ = server_handle.join();
    }
}
