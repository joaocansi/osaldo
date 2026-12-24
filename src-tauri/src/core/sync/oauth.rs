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

/// Builds the official Google Android reverse-client-ID redirect URI:
/// `<prefix>.apps.googleusercontent.com` -> `com.googleusercontent.apps.<prefix>:/oauth2redirect`.
pub fn build_android_redirect_uri(client_id: &str) -> Option<String> {
    let trimmed = client_id.trim();
    if !is_valid_google_client_id(trimmed) {
        return None;
    }
    let prefix = trimmed.strip_suffix(".apps.googleusercontent.com")?;
    Some(format!("com.googleusercontent.apps.{prefix}:/oauth2redirect"))
}

/// Extracts and validates the OAuth `code` and CSRF `state` from either a Desktop
/// loopback HTTP path (`/callback?code=...&state=...`) or an Android custom-scheme
/// deep-link URI (`com.googleusercontent.apps.xxx:/oauth2redirect?code=...&state=...`).
pub fn parse_oauth_callback_query(url_or_path: &str, expected_state: &str) -> Result<String, String> {
    let query = url_or_path.split('?').nth(1).unwrap_or("");
    let query = query.split('#').next().unwrap_or(query);

    let mut code = None;
    let mut state = None;
    let mut error = None;
    for pair in query.split('&') {
        if pair.is_empty() {
            continue;
        }
        let mut kv = pair.splitn(2, '=');
        let k = kv.next().unwrap_or("");
        let v = url_decode(kv.next().unwrap_or(""));
        match k {
            "code" => code = Some(v),
            "state" => state = Some(v),
            "error" => error = Some(v),
            _ => {}
        }
    }

    if let Some(err) = error {
        return Err(map_oauth_error(&err).to_string());
    }
    if state.as_deref() != Some(expected_state) {
        return Err("Validação de segurança falhou. Tente conectar novamente.".into());
    }
    code.filter(|c| !c.is_empty())
        .ok_or_else(|| "Código de autorização ausente.".into())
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
        let status = res.status();
        let body = res.text().await.unwrap_or_default();
        eprintln!("[saldo][oauth] token exchange failed ({status}): {body}");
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
        let status = res.status();
        let body = res.text().await.unwrap_or_default();
        eprintln!("[saldo][oauth] token exchange failed ({status}): {body}");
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
    let msg = if lower.contains("client_secret is missing") {
        "Chave secreta do cliente Google ausente. Confira GOOGLE_DESKTOP_CLIENT_SECRET no arquivo .env.local."
    } else if lower.contains("invalid_client") || lower.contains("unauthorized_client") {
        "O Google recusou as credenciais configuradas. Confira o Client ID e o Client Secret."
    } else if lower.contains("invalid_grant") {
        "A autorização expirou ou já foi usada. Tente conectar novamente."
    } else if lower.contains("access_denied") {
        "A autorização do Google Drive foi cancelada."
    } else if lower.contains("redirect_uri_mismatch") {
        "O Client ID não aceita o redirecionamento configurado. Verifique as credenciais OAuth do projeto."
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

fn url_decode(input: &str) -> String {
    let bytes = input.as_bytes();
    let mut out = Vec::with_capacity(bytes.len());
    let mut i = 0;
    while i < bytes.len() {
        if bytes[i] == b'%' && i + 2 < bytes.len() {
            if let Ok(hex) = std::str::from_utf8(&bytes[i + 1..i + 3]) {
                if let Ok(val) = u8::from_str_radix(hex, 16) {
                    out.push(val);
                    i += 3;
                    continue;
                }
            }
        }
        out.push(if bytes[i] == b'+' { b' ' } else { bytes[i] });
        i += 1;
    }
    String::from_utf8_lossy(&out).into_owned()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn builds_android_reverse_client_id_redirect_uri() {
        let uri = build_android_redirect_uri("1234567890-abc123def.apps.googleusercontent.com");
        assert_eq!(
            uri.as_deref(),
            Some("com.googleusercontent.apps.1234567890-abc123def:/oauth2redirect")
        );
        assert_eq!(build_android_redirect_uri("not-a-valid-client-id"), None);
    }

    #[test]
    fn parses_android_and_desktop_oauth_callbacks() {
        let android_cb = "com.googleusercontent.apps.12345-abc:/oauth2redirect?state=st_123&code=4%2F0AfJohX%2Babc";
        let code = parse_oauth_callback_query(android_cb, "st_123").expect("valid callback");
        assert_eq!(code, "4/0AfJohX+abc");

        let desktop_cb = "/callback?code=xyz789&state=st_123";
        let desktop_code =
            parse_oauth_callback_query(desktop_cb, "st_123").expect("valid desktop callback");
        assert_eq!(desktop_code, "xyz789");
    }

    #[test]
    fn rejects_mismatched_state_and_maps_cancel_error() {
        let mismatch = parse_oauth_callback_query("/callback?code=abc&state=wrong", "expected");
        assert!(mismatch.is_err());

        let denied = parse_oauth_callback_query(
            "saldo://oauth-cancelled?error=access_denied",
            "expected",
        );
        let msg = denied.expect_err("expected error");
        assert!(msg.contains("cancelada"));
    }
}
