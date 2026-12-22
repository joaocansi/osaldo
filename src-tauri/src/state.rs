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
use std::sync::Mutex;
use uuid::Uuid;

/// Runtime status exposed to Settings and the Desktop Status Bar.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SyncStatusDto {
    pub connected: bool,
    pub account_email: Option<String>,
    pub last_synced_at: Option<String>,
    pub oauth_configured: bool,
    pub status_label: String,
    pub error: Option<String>,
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
        self.db.upsert_preference(&pref)
    }
}

/// Managed Tauri state wrapper.
pub struct ManagedState(pub Mutex<AppContext>);
