//! Google Drive end-to-end encrypted sync IPC commands.
//!
//! Runs OAuth 2.0 PKCE on both Desktop (local loopback listener + system browser) and
//! Android (Chrome Custom Tabs + reverse-client-ID redirect intent), derives the
//! AES-256 key from the user's passphrase, and merges/uploads encrypted snapshots.

use crate::commands::ledger::build_sync_status;
use crate::core::domain::{now_millis, ConflictRecord};
use crate::core::error::CoreError;
use crate::core::sync::{
    build_desktop_auth_url, exchange_authorization_code, generate_pkce_pair,
    is_valid_google_client_id, parse_oauth_callback_query, refresh_access_token,
    GoogleDriveRemoteStore, OAuthCredentials, RemoteMetadata, RemoteSnapshot, SyncCipher,
    SyncKeyMaterial, SyncSnapshotStore, SyncSnapshotV3,
};
use crate::secrets::keys;
use crate::state::{ManagedState, PendingOAuthState, SyncExecutionLock, SyncStatusDto};
use tauri::{AppHandle, State};
use tokio::sync::oneshot;
use tokio::time::{timeout, Duration};

#[cfg(target_os = "android")]
use crate::core::sync::build_android_redirect_uri;
#[cfg(target_os = "android")]
use tauri::Emitter;

#[cfg(not(target_os = "android"))]
use tauri_plugin_opener::OpenerExt;
#[cfg(not(target_os = "android"))]
use tokio::io::{AsyncReadExt, AsyncWriteExt};
#[cfg(not(target_os = "android"))]
use tokio::net::TcpListener;

/// Resolves platform-specific Google OAuth client credentials.
///
/// Runtime environment variables (`.env.local` in dev) take precedence over compile-time
/// values embedded by `build.rs` (used in release Desktop binaries and Android APKs).
pub fn resolve_oauth_client_config() -> (String, Option<String>) {
    #[cfg(target_os = "android")]
    {
        // Android OAuth clients do not have a client secret; PKCE + package/SHA-1 protect the exchange.
        let client_id = std::env::var("GOOGLE_ANDROID_CLIENT_ID")
            .ok()
            .filter(|v| !v.trim().is_empty())
            .or_else(|| {
                option_env!("SALDO_GOOGLE_ANDROID_CLIENT_ID")
                    .map(str::trim)
                    .filter(|v| !v.is_empty())
                    .map(str::to_string)
            })
            .unwrap_or_default();
        (client_id, None)
    }

    #[cfg(not(target_os = "android"))]
    {
        let client_id = std::env::var("GOOGLE_DESKTOP_CLIENT_ID")
            .ok()
            .filter(|v| !v.trim().is_empty())
            .or_else(|| {
                option_env!("SALDO_GOOGLE_DESKTOP_CLIENT_ID")
                    .map(str::trim)
                    .filter(|v| !v.is_empty())
                    .map(str::to_string)
            })
            .unwrap_or_default();
        let client_secret = std::env::var("GOOGLE_DESKTOP_CLIENT_SECRET")
            .ok()
            .filter(|v| !v.trim().is_empty())
            .or_else(|| {
                option_env!("SALDO_GOOGLE_DESKTOP_CLIENT_SECRET")
                    .map(str::trim)
                    .filter(|v| !v.is_empty())
                    .map(str::to_string)
            });
        (client_id, client_secret)
    }
}

/// Returns the current sync connection status for Settings and the Desktop Status Bar.
#[tauri::command]
pub async fn get_sync_status(state: State<'_, ManagedState>) -> Result<SyncStatusDto, String> {
    state.run_blocking(|ctx| Ok(build_sync_status(ctx))).await
}

/// Enables or disables automatic background synchronization after local changes and app resume.
#[tauri::command]
pub async fn set_auto_sync(
    state: State<'_, ManagedState>,
    enabled: bool,
) -> Result<SyncStatusDto, String> {
    state
        .run_blocking(move |ctx| {
            ctx.db
                .set_sync_meta("sync.auto_sync", if enabled { "true" } else { "false" })
                .map_err(|e| e.to_string())?;
            Ok(build_sync_status(ctx))
        })
        .await
}

/// Receives the Android OAuth redirect URI captured by `MainActivity` and unblocks
/// the awaiting `connect_google_drive` flow.
#[tauri::command]
pub fn complete_oauth_callback(
    pending: State<'_, PendingOAuthState>,
    callback_url: String,
) -> Result<(), String> {
    if let Ok(mut guard) = pending.callback_tx.lock() {
        if let Some(tx) = guard.take() {
            let _ = tx.send(callback_url);
        }
    }
    Ok(())
}

/// Cancels any in-flight Google Drive OAuth login (Desktop loopback listener or Android Custom Tab wait).
#[tauri::command]
pub fn cancel_google_drive_connect(pending: State<'_, PendingOAuthState>) -> Result<(), String> {
    if let Ok(mut guard) = pending.cancel_tx.lock() {
        if let Some(tx) = guard.take() {
            let _ = tx.send(());
        }
    }
    if let Ok(mut guard) = pending.callback_tx.lock() {
        guard.take();
    }
    Ok(())
}

/// Connects Google Drive via OAuth 2.0 PKCE (loopback on Desktop, Chrome Custom Tabs on Android),
/// derives the AES-256 key from `passphrase`, and runs the initial bidirectional encrypted sync.
#[tauri::command]
pub async fn connect_google_drive(
    app: AppHandle,
    state: State<'_, ManagedState>,
    pending_oauth: State<'_, PendingOAuthState>,
    sync_lock: State<'_, SyncExecutionLock>,
    passphrase: String,
    allow_account_change: Option<bool>,
) -> Result<SyncStatusDto, String> {
    let (client_id, client_secret) = resolve_oauth_client_config();
    if !is_valid_google_client_id(&client_id) {
        #[cfg(target_os = "android")]
        return Err(
            "Configure GOOGLE_ANDROID_CLIENT_ID no arquivo .env.local e gere novamente o APK para habilitar o login com o Google."
                .into(),
        );
        #[cfg(not(target_os = "android"))]
        return Err(
            "Configure GOOGLE_DESKTOP_CLIENT_ID no arquivo .env.local para habilitar o login com o Google."
                .into(),
        );
    }

    let pkce = generate_pkce_pair();
    let (code, redirect_uri) =
        obtain_authorization_code(&app, &pending_oauth, &client_id, &pkce).await?;

    // Exchange authorization code for access + refresh tokens and fetch connected email.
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

    // Guard against accidentally merging a different Google account without explicit confirmation.
    if !allow_account_change.unwrap_or(false) {
        let previous_email = state
            .run_blocking(|ctx| {
                Ok(ctx
                    .db
                    .get_sync_meta("sync.last_account_email")
                    .ok()
                    .flatten()
                    .filter(|v| !v.is_empty()))
            })
            .await?;
        if let (Some(prev), Some(next)) = (previous_email, creds.account_email.as_deref()) {
            if !prev.eq_ignore_ascii_case(next) {
                return Err(format!("ACCOUNT_CHANGE_REQUIRED|{prev}|{next}"));
            }
        }
    }

    // Check whether an encrypted backup already exists and derive the Argon2id key off the async executor.
    let remote = remote_store.download().await.map_err(|e| e.to_string())?;
    let remote_bytes_for_kdf = remote.as_ref().map(|snap| snap.bytes.clone());
    let pass_for_kdf = passphrase;
    let material = tauri::async_runtime::spawn_blocking(move || {
        let cipher = SyncCipher::default();
        match remote_bytes_for_kdf {
            Some(bytes) => cipher
                .derive_from_envelope(&pass_for_kdf, &bytes)
                .map_err(|e| e.to_string()),
            None => cipher
                .derive_new(&pass_for_kdf)
                .map_err(|e| e.to_string()),
        }
    })
    .await
    .map_err(|e| format!("Falha ao derivar chave: {e}"))??;

    // Persist OAuth credentials & derived encryption key locally (auto-sync enabled by default).
    let creds_json = serde_json::to_string(&creds).map_err(|e| e.to_string())?;
    let material_json = serde_json::to_string(&material).map_err(|e| e.to_string())?;
    let email_opt = creds.account_email.clone();
    state
        .run_blocking(move |ctx| {
            ctx.secrets
                .set(keys::DRIVE_OAUTH_CREDENTIALS, creds_json)
                .map_err(|e| e.to_string())?;
            ctx.secrets
                .set(keys::SYNC_KEY_MATERIAL, material_json)
                .map_err(|e| e.to_string())?;
            if let Some(ref email) = email_opt {
                let _ = ctx.db.set_sync_meta("sync.last_account_email", email);
            }
            let _ = ctx.db.set_sync_meta("sync.auto_sync", "true");
            let _ = ctx.db.set_sync_meta("sync.dirty", "1");
            let _ = ctx.db.set_sync_meta("sync.last_remote_version", "");
            ctx.last_sync_error = None;
            Ok(())
        })
        .await?;

    // Run initial sync immediately.
    perform_sync(&state, &sync_lock, remote).await
}

/// Lists unresolved concurrent sync conflicts for review in Settings.
#[tauri::command]
pub async fn list_sync_conflicts(
    state: State<'_, ManagedState>,
) -> Result<Vec<ConflictRecord>, String> {
    state
        .run_blocking(|ctx| ctx.db.list_conflicts().map_err(|e| e.to_string()))
        .await
}

/// Resolves a sync conflict by keeping either the local or remote record and syncing immediately.
#[tauri::command]
pub async fn resolve_sync_conflict(
    state: State<'_, ManagedState>,
    sync_lock: State<'_, SyncExecutionLock>,
    conflict_id: String,
    use_remote: bool,
) -> Result<SyncStatusDto, String> {
    state
        .run_blocking(move |ctx| {
            let device_id = ctx.device_id.clone();
            SyncSnapshotStore::new(&mut ctx.db)
                .resolve_conflict(&conflict_id, use_remote, &device_id)
                .map_err(|e| e.to_string())?;
            ctx.mark_sync_dirty();
            Ok(())
        })
        .await?;
    perform_sync(&state, &sync_lock, None).await
}

/// Runs an on-demand or automatic bidirectional encrypted sync with Google Drive.
#[tauri::command]
pub async fn sync_now(
    state: State<'_, ManagedState>,
    sync_lock: State<'_, SyncExecutionLock>,
) -> Result<SyncStatusDto, String> {
    perform_sync(&state, &sync_lock, None).await
}

/// Removes local Google Drive tokens and derived key material (keeps local financial data intact).
#[tauri::command]
pub async fn disconnect_google_drive(
    state: State<'_, ManagedState>,
) -> Result<SyncStatusDto, String> {
    state
        .run_blocking(|ctx| {
            ctx.secrets
                .remove(keys::DRIVE_OAUTH_CREDENTIALS)
                .map_err(|e| e.to_string())?;
            ctx.secrets
                .remove(keys::SYNC_KEY_MATERIAL)
                .map_err(|e| e.to_string())?;
            let _ = ctx.db.set_sync_meta("sync.last_remote_version", "");
            let _ = ctx.db.set_sync_meta("sync.dirty", "1");
            ctx.last_sync_error = None;
            Ok(build_sync_status(ctx))
        })
        .await
}

/// Uploads an encrypted empty reset snapshot carrying `reset_id` to Google Drive before
/// wiping local tables so linked devices clear their data instead of resurrecting old records.
pub async fn upload_remote_factory_reset(
    state: &State<'_, ManagedState>,
    sync_lock: &State<'_, SyncExecutionLock>,
    reset_id: &str,
) -> Result<(), String> {
    let _guard = sync_lock.0.lock().await;
    let Some((creds, material)) = load_sync_secrets(state).await? else {
        return Ok(());
    };
    let creds = ensure_fresh_access_token(state, creds).await?;
    let remote_store = GoogleDriveRemoteStore::new(creds.access_token.clone());
    let cipher = SyncCipher::default();
    let existing = remote_store.head_metadata().await.map_err(|e| e.to_string())?;
    let reset_snapshot = SyncSnapshotStore::empty_reset_snapshot(reset_id.to_string());
    let raw_json = serde_json::to_vec(&reset_snapshot).map_err(|e| e.to_string())?;
    let encrypted = cipher
        .encrypt(&raw_json, &material)
        .map_err(|e| e.to_string())?;
    let _ = remote_store
        .upload(&encrypted, existing.as_ref())
        .await
        .map_err(|e| e.to_string())?;
    Ok(())
}

#[cfg(not(target_os = "android"))]
async fn obtain_authorization_code(
    app: &AppHandle,
    pending_oauth: &State<'_, PendingOAuthState>,
    client_id: &str,
    pkce: &crate::core::sync::PkcePair,
) -> Result<(String, String), String> {
    // 1. Bind an ephemeral localhost port for the OAuth loopback redirect.
    let listener = TcpListener::bind("127.0.0.1:0")
        .await
        .map_err(|e| format!("Falha ao abrir porta local de login: {e}"))?;
    let port = listener
        .local_addr()
        .map_err(|e| e.to_string())?
        .port();
    let redirect_uri = format!("http://127.0.0.1:{port}/callback");
    let auth_url = build_desktop_auth_url(client_id, &redirect_uri, pkce);

    // Register a cancellation channel (automatically cancels any previous stale attempt).
    let (cancel_tx, cancel_rx) = oneshot::channel::<()>();
    {
        let mut guard = pending_oauth
            .cancel_tx
            .lock()
            .map_err(|_| "Estado interno de autenticação bloqueado.".to_string())?;
        if let Some(prev) = guard.replace(cancel_tx) {
            let _ = prev.send(());
        }
    }

    // 2. Open system browser to Google consent screen.
    if let Err(err) = app.opener().open_url(&auth_url, None::<&str>) {
        if let Ok(mut guard) = pending_oauth.cancel_tx.lock() {
            guard.take();
        }
        return Err(format!("Não foi possível abrir o navegador: {err}"));
    }

    // 3. Wait up to 3 minutes for Google to redirect back, or abort immediately if user cancels.
    let result = await_desktop_oauth_callback(listener, &pkce.state, cancel_rx).await;
    if let Ok(mut guard) = pending_oauth.cancel_tx.lock() {
        guard.take();
    }
    let code = result?;
    Ok((code, redirect_uri))
}

#[cfg(target_os = "android")]
async fn obtain_authorization_code(
    app: &AppHandle,
    pending_oauth: &State<'_, PendingOAuthState>,
    client_id: &str,
    pkce: &crate::core::sync::PkcePair,
) -> Result<(String, String), String> {
    let redirect_uri = build_android_redirect_uri(client_id)
        .ok_or_else(|| "GOOGLE_ANDROID_CLIENT_ID inválido.".to_string())?;
    let auth_url = build_desktop_auth_url(client_id, &redirect_uri, pkce);

    // Register callback + cancellation channels (replacing any stale previous attempt).
    let (cb_tx, cb_rx) = oneshot::channel::<String>();
    let (cancel_tx, cancel_rx) = oneshot::channel::<()>();
    {
        let mut cancel_guard = pending_oauth
            .cancel_tx
            .lock()
            .map_err(|_| "Estado interno de autenticação bloqueado.".to_string())?;
        if let Some(prev) = cancel_guard.replace(cancel_tx) {
            let _ = prev.send(());
        }
    }
    {
        let mut cb_guard = pending_oauth
            .callback_tx
            .lock()
            .map_err(|_| "Estado interno de autenticação bloqueado.".to_string())?;
        *cb_guard = Some(cb_tx);
    }

    // Ask the frontend bridge to open Chrome Custom Tabs (handled natively by MainActivity).
    if let Err(err) = app.emit("saldo:open-oauth-url", &auth_url) {
        if let Ok(mut guard) = pending_oauth.callback_tx.lock() {
            guard.take();
        }
        if let Ok(mut guard) = pending_oauth.cancel_tx.lock() {
            guard.take();
        }
        return Err(format!("Não foi possível iniciar o navegador de login: {err}"));
    }

    let callback_url = tokio::select! {
        res = timeout(Duration::from_secs(180), cb_rx) => match res {
            Ok(Ok(url)) => Ok(url),
            Ok(Err(_)) => Err("A autorização do Google Drive foi cancelada.".to_string()),
            Err(_) => Err("Tempo de autorização esgotado. Tente novamente.".to_string()),
        },
        _ = cancel_rx => Err("A autorização do Google Drive foi cancelada.".to_string()),
    };

    if let Ok(mut guard) = pending_oauth.callback_tx.lock() {
        guard.take();
    }
    if let Ok(mut guard) = pending_oauth.cancel_tx.lock() {
        guard.take();
    }

    let code = parse_oauth_callback_query(&callback_url?, &pkce.state)?;
    Ok((code, redirect_uri))
}

async fn load_sync_secrets(
    state: &State<'_, ManagedState>,
) -> Result<Option<(OAuthCredentials, SyncKeyMaterial)>, String> {
    state
        .run_blocking(|ctx| {
            let Some(c) = ctx.secrets.get(keys::DRIVE_OAUTH_CREDENTIALS) else {
                return Ok(None);
            };
            let Some(m) = ctx.secrets.get(keys::SYNC_KEY_MATERIAL) else {
                return Ok(None);
            };
            Ok(Some((
                serde_json::from_str(c).map_err(|e| e.to_string())?,
                serde_json::from_str(m).map_err(|e| e.to_string())?,
            )))
        })
        .await
}

async fn ensure_fresh_access_token(
    state: &State<'_, ManagedState>,
    mut creds: OAuthCredentials,
) -> Result<OAuthCredentials, String> {
    if creds.expires_at_ms <= now_millis() {
        if let Some(ref rt) = creds.refresh_token {
            let (client_id, client_secret) = resolve_oauth_client_config();
            let mut refreshed = refresh_access_token(&client_id, client_secret.as_deref(), rt)
                .await
                .map_err(|e| e.to_string())?;
            refreshed.account_email = creds.account_email.clone();
            creds = refreshed;
            let serialized = serde_json::to_string(&creds).map_err(|e| e.to_string())?;
            state
                .run_blocking(move |ctx| {
                    let _ = ctx.secrets.set(keys::DRIVE_OAUTH_CREDENTIALS, serialized);
                    Ok(())
                })
                .await?;
        }
    }
    Ok(creds)
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
struct SyncPlan {
    should_download: bool,
    should_upload: bool,
}

/// Decides the minimal Drive operations needed for a sync pass:
/// - Idle (unchanged remote version + clean local state): 0 downloads, 0 uploads (1 HTTP call total)
/// - Pull-only (remote changed + clean local state + previously synced): download + merge only, 0 uploads
/// - First sync / local dirty / missing remote: download if changed, merge, and upload.
fn plan_sync_actions(
    local_dirty: bool,
    last_remote_version: Option<&str>,
    remote_version: Option<&str>,
) -> SyncPlan {
    let has_synced_before = last_remote_version.is_some();
    let remote_changed = match (remote_version, last_remote_version) {
        (Some(cur), Some(prev)) => cur != prev,
        (Some(_), None) => true,
        (None, _) => false,
    };
    let should_download = remote_changed;
    let should_upload = local_dirty || !has_synced_before || remote_version.is_none();
    SyncPlan {
        should_download,
        should_upload,
    }
}

async fn perform_sync(
    state: &State<'_, ManagedState>,
    sync_lock: &State<'_, SyncExecutionLock>,
    mut prefetched_remote: Option<RemoteSnapshot>,
) -> Result<SyncStatusDto, String> {
    let _guard = sync_lock.0.lock().await;

    let result: Result<SyncStatusDto, String> = async {
        let (creds, material) = load_sync_secrets(state)
            .await?
            .ok_or_else(|| "Conta Google não conectada.".to_string())?;
        let creds = ensure_fresh_access_token(state, creds).await?;
        let remote_store = GoogleDriveRemoteStore::new(creds.access_token.clone());

        let mut data_changed = false;
        let mut transferred_payload = false;

        // Retry once automatically when another device updates Drive concurrently (412).
        for attempt in 0..2 {
            let (local_dirty, last_remote_version) = state
                .run_blocking(|ctx| {
                    let dirty = ctx
                        .db
                        .get_sync_meta("sync.dirty")
                        .ok()
                        .flatten()
                        .as_deref()
                        == Some("1");
                    let last_ver = ctx
                        .db
                        .get_sync_meta("sync.last_remote_version")
                        .ok()
                        .flatten()
                        .filter(|v| !v.is_empty());
                    Ok((dirty, last_ver))
                })
                .await?;

            let prefetched = prefetched_remote.take();
            let remote_meta: Option<RemoteMetadata> = match prefetched.as_ref() {
                Some(snap) => Some(snap.metadata()),
                None => remote_store.head_metadata().await.map_err(|e| e.to_string())?,
            };

            let plan = plan_sync_actions(
                local_dirty,
                last_remote_version.as_deref(),
                remote_meta.as_ref().map(|m| m.version.as_str()),
            );

            // Fast path: remote version is identical and local DB has no unpushed changes.
            // Avoids any SQLite write (keeping WAL compact) and signals `data_changed: false`.
            if !plan.should_download && !plan.should_upload {
                break;
            }

            // Download & merge only when remote version actually advanced.
            if plan.should_download {
                let remote_snap = match prefetched {
                    Some(snap) => Some(snap),
                    None => match remote_meta.as_ref() {
                        Some(meta) => Some(
                            remote_store
                                .download_by_metadata(meta)
                                .await
                                .map_err(|e| e.to_string())?,
                        ),
                        None => None,
                    },
                };
                if let Some(snap) = remote_snap {
                    transferred_payload = true;
                    // Decrypt and parse JSON off the async executor WITHOUT holding the DB mutex.
                    let mat_clone = material.clone();
                    let parsed: SyncSnapshotV3 = tauri::async_runtime::spawn_blocking(move || {
                        let cipher = SyncCipher::default();
                        let plaintext = cipher
                            .decrypt(&snap.bytes, &mat_clone)
                            .map_err(|e| e.to_string())?;
                        serde_json::from_slice(&plaintext).map_err(|e| e.to_string())
                    })
                    .await
                    .map_err(|e| format!("Falha ao descriptografar backup: {e}"))??;

                    let merge_res = state
                        .run_blocking(move |ctx| {
                            SyncSnapshotStore::new(&mut ctx.db)
                                .merge(&parsed)
                                .map_err(|e| e.to_string())
                        })
                        .await?;
                    if merge_res.changed || merge_res.conflicts > 0 {
                        data_changed = true;
                    }
                }
            }

            // Skip upload when we only pulled remote changes and had no local mutations.
            if !plan.should_upload {
                if let Some(meta) = remote_meta.as_ref() {
                    let version = meta.version.clone();
                    state
                        .run_blocking(move |ctx| {
                            let _ = ctx.db.set_sync_meta("sync.last_remote_version", &version);
                            let _ = ctx.db.set_sync_meta("sync.dirty", "0");
                            Ok(())
                        })
                        .await?;
                }
                break;
            }

            // Export snapshot briefly under lock, then serialize & encrypt WITHOUT holding the mutex.
            let exported = state
                .run_blocking(|ctx| {
                    SyncSnapshotStore::new(&mut ctx.db)
                        .export_snapshot()
                        .map_err(|e| e.to_string())
                })
                .await?;
            let mat_clone = material.clone();
            let encrypted_outgoing = tauri::async_runtime::spawn_blocking(move || {
                let raw_json = serde_json::to_vec(&exported).map_err(|e| e.to_string())?;
                SyncCipher::default()
                    .encrypt(&raw_json, &mat_clone)
                    .map_err(|e| e.to_string())
            })
            .await
            .map_err(|e| format!("Falha ao criptografar backup: {e}"))??;

            match remote_store
                .upload(&encrypted_outgoing, remote_meta.as_ref())
                .await
            {
                Ok(new_version) => {
                    transferred_payload = true;
                    state
                        .run_blocking(move |ctx| {
                            let _ = ctx
                                .db
                                .set_sync_meta("sync.last_remote_version", &new_version);
                            let _ = ctx.db.set_sync_meta("sync.dirty", "0");
                            Ok(())
                        })
                        .await?;
                    break;
                }
                Err(CoreError::RemotePreconditionFailed) if attempt == 0 => continue,
                Err(err) => return Err(err.to_string()),
            }
        }

        state
            .run_blocking(move |ctx| {
                // Only write `sync.last_synced_at` to SQLite when data actually transferred
                // (or on first sync) so idle background version checks perform zero disk writes.
                let needs_initial_stamp = ctx
                    .db
                    .get_sync_meta("sync.last_synced_at")
                    .ok()
                    .flatten()
                    .is_none();
                if transferred_payload || needs_initial_stamp {
                    let stamp = chrono::Local::now().format("%d/%m/%Y às %H:%M").to_string();
                    let _ = ctx.db.set_sync_meta("sync.last_synced_at", &stamp);
                }
                ctx.last_sync_error = None;
                let mut status = build_sync_status(ctx);
                status.data_changed = data_changed;
                Ok(status)
            })
            .await
    }
    .await;

    if let Err(ref err_msg) = result {
        let msg = err_msg.clone();
        let _ = state
            .run_blocking(move |ctx| {
                ctx.last_sync_error = Some(msg);
                Ok(())
            })
            .await;
    }

    result
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn skips_download_and_upload_when_idle_and_version_matches() {
        let plan = plan_sync_actions(false, Some("42"), Some("42"));
        assert_eq!(
            plan,
            SyncPlan {
                should_download: false,
                should_upload: false,
            }
        );
    }

    #[test]
    fn downloads_without_uploading_when_remote_changed_and_local_is_clean() {
        let plan = plan_sync_actions(false, Some("42"), Some("43"));
        assert_eq!(
            plan,
            SyncPlan {
                should_download: true,
                should_upload: false,
            }
        );
    }

    #[test]
    fn uploads_without_downloading_when_local_is_dirty_and_remote_unchanged() {
        let plan = plan_sync_actions(true, Some("42"), Some("42"));
        assert_eq!(
            plan,
            SyncPlan {
                should_download: false,
                should_upload: true,
            }
        );
    }

    #[test]
    fn downloads_and_uploads_on_initial_connect_or_concurrent_changes() {
        assert_eq!(
            plan_sync_actions(false, None, Some("10")),
            SyncPlan {
                should_download: true,
                should_upload: true,
            }
        );
        assert_eq!(
            plan_sync_actions(true, Some("42"), Some("43")),
            SyncPlan {
                should_download: true,
                should_upload: true,
            }
        );
        assert_eq!(
            plan_sync_actions(false, None, None),
            SyncPlan {
                should_download: false,
                should_upload: true,
            }
        );
    }
}

#[cfg(not(target_os = "android"))]
async fn await_desktop_oauth_callback(
    listener: TcpListener,
    expected_state: &str,
    cancel_rx: oneshot::Receiver<()>,
) -> Result<String, String> {
    let accepted = tokio::select! {
        res = timeout(Duration::from_secs(180), listener.accept()) => match res {
            Ok(Ok(conn)) => Ok(conn),
            Ok(Err(e)) => Err(format!("Falha ao receber retorno do Google: {e}")),
            Err(_) => Err("Tempo de autorização esgotado. Tente novamente.".to_string()),
        },
        _ = cancel_rx => Err("A autorização do Google Drive foi cancelada.".to_string()),
    };

    let (mut stream, _) = accepted?;

    let mut buf = [0u8; 4096];
    let n = stream.read(&mut buf).await.unwrap_or(0);
    let req = String::from_utf8_lossy(&buf[..n]);
    let first_line = req.lines().next().unwrap_or("");
    let path = first_line.split_whitespace().nth(1).unwrap_or("");

    let html = "<html><body style='font-family:sans-serif;padding:32px'><h2>Conexão concluída</h2><p>Você já pode fechar esta aba e voltar para o Saldo.</p></body></html>";
    let response = format!(
        "HTTP/1.1 200 OK\r\nContent-Type: text/html; charset=utf-8\r\nContent-Length: {}\r\nConnection: close\r\n\r\n{}",
        html.len(),
        html
    );
    let _ = stream.write_all(response.as_bytes()).await;

    parse_oauth_callback_query(path, expected_state)
}
