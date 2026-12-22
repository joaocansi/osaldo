//! Google OAuth 2.0 PKCE helpers and token exchange for Google Drive `appDataFolder` sync.
//!
//! Using **PKCE (Proof Key for Code Exchange)** lets desktop and mobile apps authenticate
//! directly with Google via the user's system browser + localhost callback without needing
//! a central backend server.

use crate::core::error::{CoreError, CoreResult};
use base64::{engine::general_purpose::URL_SAFE_NO_PAD, Engine};
use rand::RngCore;
use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};

/// Narrow scope granting access ONLY to Saldo's hidden app folder in Google Drive.
pub const GOOGLE_DRIVE_APPDATA_SCOPE: &str = "https://www.googleapis.com/auth/drive.appdata";
pub const GOOGLE_OAUTH_AUTH_ENDPOINT: &str = "https://accounts.google.com/o/oauth2/v2/auth";
pub const GOOGLE_OAUTH_TOKEN_ENDPOINT: &str = "https://oauth2.googleapis.com/token";
/// Wire-compatible filename inside Drive `appDataFolder`.
pub const DRIVE_SYNC_FILE_NAME: &str = "osaldo-sync-v1.bin";

/// OAuth tokens persisted in the device's local secure store.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct OAuthCredentials {
    pub access_token: String,
    pub refresh_token: Option<String>,
    pub expires_at_ms: i64,
    pub account_email: Option<String>,
}

/// Generated PKCE verifier + S256 challenge + CSRF state token.
#[derive(Debug, Clone)]
pub struct PkcePair {
    pub code_verifier: String,
    pub code_challenge: String,
    pub state: String,
}

/// Generates a cryptographically random PKCE verifier, S256 challenge, and state token.
pub fn generate_pkce_pair() -> PkcePair {
    let mut verifier_raw = [0u8; 32];
    let mut state_raw = [0u8; 16];
    rand::thread_rng().fill_bytes(&mut verifier_raw);
    rand::thread_rng().fill_bytes(&mut state_raw);

    let code_verifier = URL_SAFE_NO_PAD.encode(verifier_raw);
    let digest = Sha256::digest(code_verifier.as_bytes());
    let code_challenge = URL_SAFE_NO_PAD.encode(digest);
    let state = URL_SAFE_NO_PAD.encode(state_raw);

    PkcePair {
        code_verifier,
        code_challenge,
        state,
    }
}

/// Checks whether a string looks like a valid Google OAuth Client ID.
pub fn is_valid_google_client_id(value: &str) -> bool {
    let trimmed = value.trim();
    trimmed.ends_with(".apps.googleusercontent.com")
        && trimmed
            .split('-')
            .next()
            .map(|prefix| !prefix.is_empty() && prefix.chars().all(|c| c.is_ascii_digit()))
            .unwrap_or(false)
}

/// Builds the Google OAuth 2.0 browser authorization URL for a loopback redirect URI.
pub fn build_desktop_auth_url(client_id: &str, redirect_uri: &str, pkce: &PkcePair) -> String {
    let params = [
        ("client_id", client_id),
        ("redirect_uri", redirect_uri),
        ("response_type", "code"),
        ("scope", GOOGLE_DRIVE_APPDATA_SCOPE),
        ("access_type", "offline"),
        ("prompt", "consent"),
        ("code_challenge", pkce.code_challenge.as_str()),
        ("code_challenge_method", "S256"),
        ("state", pkce.state.as_str()),
    ];
    let query = params
        .iter()
        .map(|(k, v)| format!("{}={}", k, url_encode(v)))
        .collect::<Vec<_>>()
        .join("&");
    format!("{}?{}", GOOGLE_OAUTH_AUTH_ENDPOINT, query)
}

#[derive(Debug, Deserialize)]
struct TokenResponse {
    access_token: String,
    refresh_token: Option<String>,
    expires_in: Option<i64>,
}

/// Exchanges a one-time OAuth authorization code for access + refresh tokens.
pub async fn exchange_authorization_code(
    client_id: &str,
    client_secret: Option<&str>,
    code: &str,
    redirect_uri: &str,
    code_verifier: &str,
) -> CoreResult<OAuthCredentials> {
    let mut form: Vec<(&str, &str)> = vec![
        ("grant_type", "authorization_code"),
        ("client_id", client_id),
        ("code", code),
        ("redirect_uri", redirect_uri),
        ("code_verifier", code_verifier),
    ];
    if let Some(secret) = client_secret.filter(|s| !s.trim().is_empty()) {
        form.push(("client_secret", secret));
    }

    let client = reqwest::Client::new();
    let res = client
        .post(GOOGLE_OAUTH_TOKEN_ENDPOINT)
        .form(&form)
        .send()
        .await
        .map_err(|e| map_oauth_error(&e.to_string()))?;

    if !res.status().is_success() {
        let body = res.text().await.unwrap_or_default();
        return Err(map_oauth_error(&body));
    }

    let parsed: TokenResponse = res
        .json()
        .await
        .map_err(|e| CoreError::Sync(format!("Resposta inválida do Google: {e}")))?;
    let ttl_ms = parsed.expires_in.unwrap_or(3600) * 1000;
    Ok(OAuthCredentials {
        access_token: parsed.access_token,
        refresh_token: parsed.refresh_token,
        expires_at_ms: crate::core::domain::now_millis() + ttl_ms - 60_000,
        account_email: None,
    })
}

/// Refreshes an expired access token using the stored `refresh_token`.
pub async fn refresh_access_token(
    client_id: &str,
    client_secret: Option<&str>,
    refresh_token: &str,
) -> CoreResult<OAuthCredentials> {
    let mut form: Vec<(&str, &str)> = vec![
        ("grant_type", "refresh_token"),
        ("client_id", client_id),
        ("refresh_token", refresh_token),
    ];
    if let Some(secret) = client_secret.filter(|s| !s.trim().is_empty()) {
        form.push(("client_secret", secret));
    }

    let client = reqwest::Client::new();
    let res = client
        .post(GOOGLE_OAUTH_TOKEN_ENDPOINT)
        .form(&form)
        .send()
        .await
        .map_err(|e| map_oauth_error(&e.to_string()))?;

    if !res.status().is_success() {
        let body = res.text().await.unwrap_or_default();
        return Err(map_oauth_error(&body));
    }

    let parsed: TokenResponse = res
        .json()
        .await
        .map_err(|e| CoreError::Sync(format!("Resposta inválida do Google: {e}")))?;
    let ttl_ms = parsed.expires_in.unwrap_or(3600) * 1000;
    Ok(OAuthCredentials {
        access_token: parsed.access_token,
        refresh_token: parsed
            .refresh_token
            .or_else(|| Some(refresh_token.to_string())),
        expires_at_ms: crate::core::domain::now_millis() + ttl_ms - 60_000,
        account_email: None,
    })
}

/// Translates raw Google OAuth errors into clear Brazilian Portuguese user messages.
pub fn map_oauth_error(raw: &str) -> CoreError {
    let lower = raw.to_lowercase();
    let msg = if lower.contains("invalid_client") || lower.contains("unauthorized_client") {
        "O Google recusou as credenciais configuradas. Confira o Client ID e o Client Secret."
    } else if lower.contains("invalid_grant") {
        "A autorização expirou ou já foi usada. Tente conectar novamente."
    } else if lower.contains("access_denied") {
        "A autorização do Google Drive foi cancelada."
    } else if lower.contains("redirect_uri_mismatch") {
        "O Client ID não aceita redirecionamento local. Use uma credencial para computador."
    } else if lower.contains("timeout") || lower.contains("expirou") {
        "A autorização expirou. Volte ao aplicativo e tente novamente."
    } else if lower.contains("dns") || lower.contains("connect") || lower.contains("network") {
        "Sem conexão com a internet ao falar com o Google."
    } else {
        "Não foi possível concluir a conexão com o Google Drive."
    };
    CoreError::Sync(msg.to_string())
}

fn url_encode(input: &str) -> String {
    let mut out = String::with_capacity(input.len());
    for byte in input.bytes() {
        match byte {
            b'A'..=b'Z' | b'a'..=b'z' | b'0'..=b'9' | b'-' | b'_' | b'.' | b'~' => {
                out.push(byte as char);
            }
            _ => out.push_str(&format!("%{:02X}", byte)),
        }
    }
    out
}
