//! Local secret storage for OAuth credentials, derived sync key material, and AI API keys.
//!
//! Secrets are stored separately from the SQLite database inside the OS application
//! data directory with restricted owner-only permissions (`0600` on Unix) so database
//! backups never accidentally contain raw API keys or OAuth tokens.

use crate::core::error::{CoreError, CoreResult};
use std::collections::BTreeMap;
use std::fs;
use std::path::{Path, PathBuf};

/// Key names for sensitive values stored outside SQLite.
pub mod keys {
    pub const DRIVE_OAUTH_CREDENTIALS: &str = "osaldo.drive.credentials";
    pub const SYNC_KEY_MATERIAL: &str = "osaldo.sync.encryption_key";
    pub const AI_API_KEY: &str = "osaldo.ai.api_key";
}

/// File-backed JSON key-value store with owner-only file permissions.
pub struct LocalSecretStore {
    path: PathBuf,
    entries: BTreeMap<String, String>,
}

impl LocalSecretStore {
    /// Opens or initializes the secret store file under `app_dir`.
    pub fn open(app_dir: &Path) -> CoreResult<Self> {
        fs::create_dir_all(app_dir)
            .map_err(|e| CoreError::Sync(format!("Não foi possível criar diretório local: {e}")))?;
        let path = app_dir.join("secrets.json");
        let entries = if path.exists() {
            let raw = fs::read_to_string(&path).unwrap_or_default();
            serde_json::from_str(&raw).unwrap_or_default()
        } else {
            BTreeMap::new()
        };
        Ok(Self { path, entries })
    }

    pub fn get(&self, key: &str) -> Option<&str> {
        self.entries.get(key).map(String::as_str)
    }

    pub fn set(&mut self, key: &str, value: String) -> CoreResult<()> {
        self.entries.insert(key.to_string(), value);
        self.persist()
    }

    pub fn remove(&mut self, key: &str) -> CoreResult<()> {
        self.entries.remove(key);
        self.persist()
    }

    fn persist(&self) -> CoreResult<()> {
        let json = serde_json::to_string_pretty(&self.entries)?;
        fs::write(&self.path, json)
            .map_err(|e| CoreError::Sync(format!("Falha ao salvar credenciais locais: {e}")))?;

        // Restrict permissions to owner read/write (0600) on Linux/macOS/Android.
        #[cfg(unix)]
        {
            use std::os::unix::fs::PermissionsExt;
            let _ = fs::set_permissions(&self.path, fs::Permissions::from_mode(0o600));
        }
        Ok(())
    }
}
