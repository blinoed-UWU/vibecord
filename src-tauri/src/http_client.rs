use std::sync::OnceLock;
use std::time::Duration;

use anyhow::{Context, Result};
use reqwest::Client;

static HTTP_CLIENT: OnceLock<Client> = OnceLock::new();

fn build_shared_client() -> Result<Client> {
    Client::builder()
        .user_agent(concat!("VibeCord/", env!("CARGO_PKG_VERSION")))
        .connect_timeout(Duration::from_secs(10))
        .tcp_keepalive(Duration::from_secs(30))
        .pool_idle_timeout(Duration::from_secs(90))
        .pool_max_idle_per_host(4)
        .build()
        .context("ошибка инициализации общего HTTP-клиента")
}

/// Return a process-wide shared `reqwest::Client` backed by a reusable connection pool
/// and pre-initialized rustls root store.
pub fn shared_http_client() -> Result<&'static Client> {
    if let Some(client) = HTTP_CLIENT.get() {
        return Ok(client);
    }
    let built = build_shared_client()?;
    let _ = HTTP_CLIENT.set(built);
    HTTP_CLIENT
        .get()
        .context("не удалось получить инициализированный HTTP-клиент")
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn reuses_singleton_http_client_instance() {
        let first = shared_http_client().expect("first client init");
        let second = shared_http_client().expect("second client lookup");
        assert!(std::ptr::eq(first, second));
    }
}
