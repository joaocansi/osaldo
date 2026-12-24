//! Shared Tauri application state holding the SQLite database, secret store, and device ID.
//!
//! Because Tauri executes IPC commands concurrently across threads, we wrap mutable
//! state inside a `std::sync::Mutex<AppContext>`. Every command locks the mutex briefly,
//! delegates all work to `saldo-core`, and releases the lock before returning JSON.

use crate::secrets::LocalSecretStore;
use crate::core::domain::{now_millis, PreferenceRecord, VectorClock};
use crate::core::error::CoreResult;
use crate::core::storage::SqliteDatabase;
use crate::core::sync::tick_clock;
use serde::{Deserialize, Serialize};
use std::path::Path;
use std::sync::{Arc, Mutex};
use uuid::Uuid;

/// Runtime status exposed to Settings and the Desktop Status Bar.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SyncStatusDto {
    pub connected: bool,
    pub auto_sync: bool,
    pub account_email: Option<String>,
    pub last_synced_at: Option<String>,
    pub oauth_configured: bool,
    pub status_label: String,
    pub conflict_count: usize,
    pub error: Option<String>,
    /// True only when a sync pass actually merged remote changes or new conflicts into SQLite.
    /// Allows the frontend to skip full dashboard/hydration reloads after idle no-op sync checks.
    #[serde(default)]
    pub data_changed: bool,
}

/// Core stateful context owned by the Tauri process.
pub struct AppContext {
    pub db: SqliteDatabase,
    pub secrets: LocalSecretStore,
    pub device_id: String,
    pub last_sync_error: Option<String>,
}

impl AppContext {
    /// Initializes SQLite, secret store, and a stable per-device UUID inside `app_dir`.
    pub fn init(app_dir: &Path) -> CoreResult<Self> {
        std::fs::create_dir_all(app_dir).ok();
        let db_path = app_dir.join("saldo.db");
        let db = SqliteDatabase::open(db_path)?;
        let secrets = LocalSecretStore::open(app_dir)?;

        let device_id = match db.get_sync_meta("device.id")? {
            Some(existing) => existing,
            None => {
                let id = format!("dev_{}", &Uuid::new_v4().simple().to_string()[..12]);
                db.set_sync_meta("device.id", &id)?;
                id
            }
        };

        Ok(Self {
            db,
            secrets,
            device_id,
            last_sync_error: None,
        })
    }

    /// Marks local state as having unpushed changes so the next sync uploads to Google Drive.
    pub fn mark_sync_dirty(&self) {
        let _ = self.db.set_sync_meta("sync.dirty", "1");
    }

    /// Helper for saving a typed JSON preference with vector-clock tracking.
    pub fn save_preference<T: Serialize>(
        &self,
        key: &str,
        value: &T,
        synchronizable: bool,
    ) -> CoreResult<()> {
        let existing = self.db.get_preference(key)?;
        let prev_clock = existing
            .map(|p| p.vector_clock)
            .unwrap_or_else(VectorClock::new);
        let pref = PreferenceRecord {
            key: key.to_string(),
            value_json: serde_json::to_string(value)?,
            synchronizable,
            updated_at: now_millis(),
            origin_device_id: self.device_id.clone(),
            vector_clock: tick_clock(&prev_clock, &self.device_id),
        };
        self.db.upsert_preference(&pref)?;
        if synchronizable {
            self.mark_sync_dirty();
        }
        Ok(())
    }
}

/// Managed Tauri state wrapper backed by an `Arc<Mutex<AppContext>>` so async IPC commands
/// can safely run blocking SQLite and financial computation on Tokio's blocking pool without
/// ever stalling the GTK / WebKitGTK / Android main UI thread.
pub struct ManagedState(pub Arc<Mutex<AppContext>>);

impl ManagedState {
    pub fn new(ctx: AppContext) -> Self {
        Self(Arc::new(Mutex::new(ctx)))
    }

    /// Runs a blocking SQLite or domain closure off the GUI main thread via `spawn_blocking`.
    pub async fn run_blocking<F, R>(&self, work: F) -> Result<R, String>
    where
        F: FnOnce(&mut AppContext) -> Result<R, String> + Send + 'static,
        R: Send + 'static,
    {
        let shared = Arc::clone(&self.0);
        tauri::async_runtime::spawn_blocking(move || {
            let mut ctx = shared
                .lock()
                .map_err(|_| "Estado interno bloqueado.".to_string())?;
            work(&mut ctx)
        })
        .await
        .map_err(|e| format!("Falha interna ao executar tarefa: {e}"))?
    }
}

/// Holds active one-shot channels for an in-flight Google OAuth flow (Desktop & Android)
/// so either a deep-link callback or an explicit user cancellation unblocks immediately.
#[derive(Default)]
pub struct PendingOAuthState {
    pub callback_tx: Mutex<Option<tokio::sync::oneshot::Sender<String>>>,
    pub cancel_tx: Mutex<Option<tokio::sync::oneshot::Sender<()>>>,
}

/// Async mutex serializing outbound Google Drive sync / remote reset operations so
/// concurrent auto-sync triggers never race on Drive optimistic version checks.
#[derive(Default)]
pub struct SyncExecutionLock(pub tokio::sync::Mutex<()>);
