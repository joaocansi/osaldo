//! Google Drive end-to-end encrypted sync IPC commands.
//!
//! Runs OAuth 2.0 PKCE via a local loopback listener + system browser, derives the
//! AES-256 key from the user's passphrase, and merges/uploads encrypted snapshots.

use crate::commands::ledger::build_sync_status;
use crate::secrets::keys;
use crate::state::{ManagedState, SyncStatusDto};
use crate::core::domain::now_millis;
use crate::core::sync::{
    build_desktop_auth_url, exchange_authorization_code, generate_pkce_pair,
    is_valid_google_client_id, refresh_access_token, GoogleDriveRemoteStore, OAuthCredentials,
    SyncCipher, SyncKeyMaterial, SyncSnapshotStore, SyncSnapshotV3,
};
use tauri::{AppHandle, State};
use tauri_plugin_opener::OpenerExt;
use tokio::io::{AsyncReadExt, AsyncWriteExt};
use tokio::net::TcpListener;
use tokio::time::{timeout, Duration};

/// Returns the current sync connection status for Settings and the Desktop Status Bar.
#[tauri::command]
pub fn get_sync_status(state: State<ManagedState>) -> Result<SyncStatusDto, String> {
    let ctx = state.0.lock().map_err(|_| "Estado interno bloqueado.")?;
    Ok(build_sync_status(&ctx))
}

/// Connects Google Drive via loopback OAuth 2.0 PKCE, derives the AES-256 key from `passphrase`,
/// and runs the initial bidirectional encrypted sync.
#[tauri::command]
pub async fn connect_google_drive(
    app: AppHandle,
    state: State<'_, ManagedState>,
    passphrase: String,
) -> Result<SyncStatusDto, String> {
    let client_id = std::env::var("GOOGLE_DESKTOP_CLIENT_ID").unwrap_or_default();
    let client_secret = std::env::var("GOOGLE_DESKTOP_CLIENT_SECRET").ok();
    if !is_valid_google_client_id(&client_id) {
        return Err(
            "Configure GOOGLE_DESKTOP_CLIENT_ID no arquivo .env.local para habilitar o login com o Google."
                .into(),
        );
    }

    // 1. Bind an ephemeral localhost port for the OAuth loopback redirect.
    let listener = TcpListener::bind("127.0.0.1:0")
        .await
        .map_err(|e| format!("Falha ao abrir porta local de login: {e}"))?;
    let port = listener
        .local_addr()
        .map_err(|e| e.to_string())?
        .port();
    let redirect_uri = format!("http://127.0.0.1:{port}/callback");
    let pkce = generate_pkce_pair();
    let auth_url = build_desktop_auth_url(&client_id, &redirect_uri, &pkce);

    // 2. Open system browser to Google consent screen.
    app.opener()
        .open_url(&auth_url, None::<&str>)
        .map_err(|e| format!("Não foi possível abrir o navegador: {e}"))?;

    // 3. Wait up to 3 minutes for Google to redirect back with `?code=...&state=...`.
    let code = await_oauth_callback(listener, &pkce.state).await?;

    // 4. Exchange code for OAuth tokens and fetch connected email.
    let mut creds = exchange_authorization_code(
        &client_id,
        client_secret.as_deref(),
        &code,
        &redirect_uri,
        &pkce.code_verifier,
    )
    .await
    .map_err(|e| e.to_string())?;

    let remote_store = GoogleDriveRemoteStore::new(creds.access_token.clone());
    creds.account_email = remote_store.fetch_account_email().await;

    // 5. Check whether an encrypted backup already exists so we derive using its salt or create a new one.
    let cipher = SyncCipher::default();
    let remote = remote_store.download().await.map_err(|e| e.to_string())?;
    let material = match remote {
        Some(ref snap) => cipher
            .derive_from_envelope(&passphrase, &snap.bytes)
            .map_err(|e| e.to_string())?,
        None => cipher.derive_new(&passphrase).map_err(|e| e.to_string())?,
    };

    // 6. Persist OAuth credentials & derived encryption key locally.
    {
        let mut ctx = state.0.lock().map_err(|_| "Estado interno bloqueado.")?;
        ctx.secrets
            .set(
                keys::DRIVE_OAUTH_CREDENTIALS,
                serde_json::to_string(&creds).map_err(|e| e.to_string())?,
            )
            .map_err(|e| e.to_string())?;
        ctx.secrets
            .set(
                keys::SYNC_KEY_MATERIAL,
                serde_json::to_string(&material).map_err(|e| e.to_string())?,
            )
            .map_err(|e| e.to_string())?;
        ctx.last_sync_error = None;
    }

    // 7. Run initial sync immediately.
    perform_sync(&state, remote).await
}

/// Runs an on-demand bidirectional encrypted sync with Google Drive.
#[tauri::command]
pub async fn sync_now(state: State<'_, ManagedState>) -> Result<SyncStatusDto, String> {
    perform_sync(&state, None).await
}

/// Removes local Google Drive tokens and derived key material (keeps local financial data intact).
#[tauri::command]
pub fn disconnect_google_drive(state: State<ManagedState>) -> Result<SyncStatusDto, String> {
    let mut ctx = state.0.lock().map_err(|_| "Estado interno bloqueado.")?;
    ctx.secrets
        .remove(keys::DRIVE_OAUTH_CREDENTIALS)
        .map_err(|e| e.to_string())?;
    ctx.secrets
        .remove(keys::SYNC_KEY_MATERIAL)
        .map_err(|e| e.to_string())?;
    ctx.last_sync_error = None;
    Ok(build_sync_status(&ctx))
}

async fn perform_sync(
    state: &State<'_, ManagedState>,
    prefetched_remote: Option<crate::core::sync::RemoteSnapshot>,
) -> Result<SyncStatusDto, String> {
    let (mut creds, material): (OAuthCredentials, SyncKeyMaterial) = {
        let ctx = state.0.lock().map_err(|_| "Estado interno bloqueado.")?;
        let c = ctx
            .secrets
            .get(keys::DRIVE_OAUTH_CREDENTIALS)
            .ok_or("Conta Google não conectada.")?;
        let m = ctx
            .secrets
            .get(keys::SYNC_KEY_MATERIAL)
            .ok_or("Chave de criptografia não configurada.")?;
        (
            serde_json::from_str(c).map_err(|e| e.to_string())?,
            serde_json::from_str(m).map_err(|e| e.to_string())?,
        )
    };

    // Refresh expired access token automatically when needed.
    if creds.expires_at_ms <= now_millis() {
        if let Some(ref rt) = creds.refresh_token {
            let client_id = std::env::var("GOOGLE_DESKTOP_CLIENT_ID").unwrap_or_default();
            let client_secret = std::env::var("GOOGLE_DESKTOP_CLIENT_SECRET").ok();
            let mut refreshed = refresh_access_token(&client_id, client_secret.as_deref(), rt)
                .await
                .map_err(|e| e.to_string())?;
            refreshed.account_email = creds.account_email.clone();
            creds = refreshed;
            let mut ctx = state.0.lock().map_err(|_| "Estado interno bloqueado.")?;
            let _ = ctx.secrets.set(
                keys::DRIVE_OAUTH_CREDENTIALS,
                serde_json::to_string(&creds).map_err(|e| e.to_string())?,
            );
        }
    }

    let remote_store = GoogleDriveRemoteStore::new(creds.access_token.clone());
    let cipher = SyncCipher::default();

    let remote = match prefetched_remote {
        Some(snap) => Some(snap),
        None => remote_store.download().await.map_err(|e| e.to_string())?,
    };

    // Decrypt & merge remote snapshot into local SQLite, then export merged state.
    let encrypted_outgoing = {
        let mut ctx = state.0.lock().map_err(|_| "Estado interno bloqueado.")?;
        if let Some(ref snap) = remote {
            let plaintext = cipher
                .decrypt(&snap.bytes, &material)
                .map_err(|e| e.to_string())?;
            let parsed: SyncSnapshotV3 =
                serde_json::from_slice(&plaintext).map_err(|e| e.to_string())?;
            SyncSnapshotStore::new(&mut ctx.db)
                .merge(&parsed)
                .map_err(|e| e.to_string())?;
        }
        let exported = SyncSnapshotStore::new(&mut ctx.db)
            .export_snapshot()
            .map_err(|e| e.to_string())?;
        let raw_json = serde_json::to_vec(&exported).map_err(|e| e.to_string())?;
        cipher
            .encrypt(&raw_json, &material)
            .map_err(|e| e.to_string())?
    };

    // Upload encrypted snapshot with optimistic concurrency lock.
    remote_store
        .upload(&encrypted_outgoing, remote.as_ref())
        .await
        .map_err(|e| e.to_string())?;

    let mut ctx = state.0.lock().map_err(|_| "Estado interno bloqueado.")?;
    let stamp = chrono::Local::now().format("%d/%m/%Y às %H:%M").to_string();
    let _ = ctx.db.set_sync_meta("sync.last_synced_at", &stamp);
    ctx.last_sync_error = None;
    Ok(build_sync_status(&ctx))
}

async fn await_oauth_callback(listener: TcpListener, expected_state: &str) -> Result<String, String> {
    let (mut stream, _) = timeout(Duration::from_secs(180), listener.accept())
        .await
        .map_err(|_| "Tempo de autorização esgotado. Tente novamente.".to_string())?
        .map_err(|e| format!("Falha ao receber retorno do Google: {e}"))?;

    let mut buf = [0u8; 4096];
    let n = stream.read(&mut buf).await.unwrap_or(0);
    let req = String::from_utf8_lossy(&buf[..n]);
    let first_line = req.lines().next().unwrap_or("");
    let path = first_line.split_whitespace().nth(1).unwrap_or("");
    let query = path.split('?').nth(1).unwrap_or("");

    let mut code = None;
    let mut state = None;
    let mut error = None;
    for pair in query.split('&') {
        let mut kv = pair.splitn(2, '=');
        let k = kv.next().unwrap_or("");
        let v = kv.next().unwrap_or("");
        match k {
            "code" => code = Some(v.to_string()),
            "state" => state = Some(v.to_string()),
            "error" => error = Some(v.to_string()),
            _ => {}
        }
    }

    let html = "<html><body style='font-family:sans-serif;padding:32px'><h2>Conexão concluída</h2><p>Você já pode fechar esta aba e voltar para o Saldo.</p></body></html>";
    let response = format!(
        "HTTP/1.1 200 OK\r\nContent-Type: text/html; charset=utf-8\r\nContent-Length: {}\r\nConnection: close\r\n\r\n{}",
        html.len(),
        html
    );
    let _ = stream.write_all(response.as_bytes()).await;

    if let Some(err) = error {
        return Err(crate::core::sync::map_oauth_error(&err).to_string());
    }
    if state.as_deref() != Some(expected_state) {
        return Err("Validação de segurança falhou. Tente conectar novamente.".into());
    }
    code.ok_or_else(|| "Código de autorização ausente.".into())
}
