use std::path::Path;

use anyhow::{bail, Context, Result};
use reqwest::multipart::{Form, Part};
use serde::Deserialize;

use crate::discord_rpc::validate_client_id;
use crate::models::DiscordAppLookup;

const MAX_IMAGE_BYTES: u64 = 20 * 1024 * 1024; // 20 MB safety cap

#[derive(Debug, Deserialize)]
struct DiscordRpcAppApi {
    id: String,
    name: String,
    icon: Option<String>,
}

pub async fn upload_local_image(file_path: &str) -> Result<String> {
    let path = Path::new(file_path);
    if !path.is_file() {
        bail!("файл не найден: {}", path.display());
    }

    let ext = path
        .extension()
        .and_then(|e| e.to_str())
        .map(|s| s.to_ascii_lowercase())
        .unwrap_or_default();

    let mime = match ext.as_str() {
        "png" => "image/png",
        "jpg" | "jpeg" => "image/jpeg",
        "gif" => "image/gif",
        "webp" => "image/webp",
        _ => bail!("поддерживаются только PNG, JPG, GIF и WebP"),
    };

    let meta = tokio::fs::metadata(path)
        .await
        .with_context(|| format!("не удалось получить размер файла {}", path.display()))?;
    if meta.len() == 0 {
        bail!("файл пуст");
    }
    if meta.len() > MAX_IMAGE_BYTES {
        bail!("файл превышает лимит 20 МБ");
    }

    let bytes = tokio::fs::read(path)
        .await
        .with_context(|| format!("не удалось прочитать файл {}", path.display()))?;
    let file_name = path
        .file_name()
        .and_then(|n| n.to_str())
        .unwrap_or("image.png")
        .to_string();

    let part = Part::bytes(bytes)
        .file_name(file_name)
        .mime_str(mime)
        .context("ошибка подготовки multipart файла")?;

    let form = Form::new()
        .text("reqtype", "fileupload")
        .part("fileToUpload", part);

    let client = reqwest::Client::builder()
        .user_agent(format!("VibeCord/{}", env!("CARGO_PKG_VERSION")))
        .timeout(std::time::Duration::from_secs(30))
        .build()
        .context("ошибка инициализации HTTP-клиента")?;

    let response = client
        .post("https://catbox.moe/user/api.php")
        .multipart(form)
        .send()
        .await
        .context("не удалось подключиться к catbox.moe для загрузки изображения")?;

    if !response.status().is_success() {
        bail!("хостинг картинок вернул ошибку HTTP {}", response.status());
    }

    let body = response
        .text()
        .await
        .context("не удалось прочитать ответ хостинга")?;
    let url = body.trim().to_string();
    if !url.starts_with("https://") {
        bail!("неожиданный ответ от хостинга картинок: {url}");
    }

    Ok(url)
}

pub async fn lookup_discord_app(client_id: &str) -> Result<DiscordAppLookup> {
    let valid_id = validate_client_id(client_id).map_err(|e| anyhow::anyhow!(e.to_string()))?;

    let client = reqwest::Client::builder()
        .user_agent(format!("VibeCord/{}", env!("CARGO_PKG_VERSION")))
        .timeout(std::time::Duration::from_secs(10))
        .build()
        .context("ошибка инициализации HTTP-клиента")?;

    let url = format!("https://discord.com/api/v10/applications/{valid_id}/rpc");
    let resp = client
        .get(&url)
        .send()
        .await
        .context("не удалось запросить данные приложения у Discord")?;

    if !resp.status().is_success() {
        bail!(
            "Discord не нашел приложение с ID {valid_id} (HTTP {})",
            resp.status()
        );
    }

    let parsed: DiscordRpcAppApi = resp
        .json()
        .await
        .context("не удалось разобрать ответ Discord API")?;

    let icon_url = parsed
        .icon
        .filter(|h| !h.is_empty())
        .map(|hash| format!("https://cdn.discordapp.com/app-icons/{}/{hash}.png?size=128", parsed.id));

    Ok(DiscordAppLookup {
        id: parsed.id,
        name: parsed.name,
        icon_url,
    })
}
