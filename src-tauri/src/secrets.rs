//! Encrypted local secret storage for OAuth credentials, derived sync key material,
//! and AI API keys.
//!
//! Secrets are stored separately from SQLite inside `secrets.json` encrypted at rest with
//! **AES-256-GCM** (`version: 2`). On Desktop (Linux / macOS / Windows), the 256-bit vault
//! key is stored in the native OS credential store (Secret Service / Keychain / Credential
//! Manager) whenever available, falling back cleanly to an owner-only (`0600`) `.vault.key`
//! file on Android (protected by Android FBE + SELinux app sandbox) or headless Linux.
//! Legacy v1 plaintext `secrets.json` files are transparently migrated on first open.

use crate::core::error::{CoreError, CoreResult};
use aes_gcm::{
    aead::{Aead, KeyInit},
    Aes256Gcm, Nonce,
};
use base64::{engine::general_purpose::STANDARD as B64, Engine};
use rand::RngCore;
use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;
use std::fs;
use std::path::{Path, PathBuf};

/// Key names for sensitive values stored outside SQLite.
pub mod keys {
    pub const DRIVE_OAUTH_CREDENTIALS: &str = "osaldo.drive.credentials";
    pub const SYNC_KEY_MATERIAL: &str = "osaldo.sync.encryption_key";
    pub const AI_API_KEY: &str = "osaldo.ai.api_key";
}

#[cfg(not(target_os = "android"))]
const KEYRING_SERVICE: &str = "app.saldo.classic";
#[cfg(not(target_os = "android"))]
const KEYRING_ENTRY_USER: &str = "local-secret-vault-key-v1";

#[derive(Debug, Serialize, Deserialize)]
struct EncryptedVaultEnvelope {
    version: u8,
    cipher: String,
    nonce: String,
    ciphertext: String,
}

/// Encrypted file-backed key-value store with OS keyring master key and transparent migration.
pub struct LocalSecretStore {
    path: PathBuf,
    vault_key: [u8; 32],
    entries: BTreeMap<String, String>,
}

impl LocalSecretStore {
    /// Opens or initializes the encrypted secret store inside `app_dir`.
    pub fn open(app_dir: &Path) -> CoreResult<Self> {
        fs::create_dir_all(app_dir)
            .map_err(|e| CoreError::Sync(format!("Não foi possível criar diretório local: {e}")))?;

        let vault_key = load_or_create_vault_key(app_dir)?;
        let path = app_dir.join("secrets.json");

        let mut migrated_from_plaintext = false;
        let entries = if path.exists() {
            let raw = fs::read_to_string(&path).unwrap_or_default();
            if raw.trim().is_empty() {
                BTreeMap::new()
            } else if let Ok(env) = serde_json::from_str::<EncryptedVaultEnvelope>(&raw) {
                if env.version == 2 && env.cipher == "aes-256-gcm" {
                    decrypt_entries(&vault_key, &env).unwrap_or_default()
                } else {
                    BTreeMap::new()
                }
            } else if let Ok(legacy) = serde_json::from_str::<BTreeMap<String, String>>(&raw) {
                // Transparently upgrade legacy plaintext secrets.json to AES-256-GCM v2.
                migrated_from_plaintext = !legacy.is_empty();
                legacy
            } else {
                BTreeMap::new()
            }
        } else {
            BTreeMap::new()
        };

        let store = Self {
            path,
            vault_key,
            entries,
        };
        if migrated_from_plaintext {
            store.persist()?;
        }
        Ok(store)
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
        let envelope = encrypt_entries(&self.vault_key, &self.entries)?;
        let json = serde_json::to_string_pretty(&envelope)?;
        write_owner_only(&self.path, json.as_bytes())
    }
}

fn load_or_create_vault_key(app_dir: &Path) -> CoreResult<[u8; 32]> {
    let key_file = app_dir.join(".vault.key");

    // 1. Prefer OS native credential manager on Desktop when unlocked and available.
    #[cfg(not(target_os = "android"))]
    if !cfg!(test) {
        if let Ok(entry) = keyring::Entry::new(KEYRING_SERVICE, KEYRING_ENTRY_USER) {
            if let Ok(existing_b64) = entry.get_password() {
                if let Some(decoded) = decode_key_b64(&existing_b64) {
                    return Ok(decoded);
                }
            }
            // If a legacy local key file exists, migrate it into the OS keyring seamlessly.
            if let Some(file_key) = read_key_file(&key_file) {
                let _ = entry.set_password(&B64.encode(file_key));
                return Ok(file_key);
            }
            let generated = random_vault_key();
            if entry.set_password(&B64.encode(generated)).is_ok() {
                return Ok(generated);
            }
        }
    }

    // 2. Fallback to owner-only key file inside app-private directory (Android FBE / headless Linux / tests).
    if let Some(existing) = read_key_file(&key_file) {
        return Ok(existing);
    }
    let generated = random_vault_key();
    write_owner_only(&key_file, B64.encode(generated).as_bytes())?;
    Ok(generated)
}

fn random_vault_key() -> [u8; 32] {
    let mut key = [0u8; 32];
    rand::thread_rng().fill_bytes(&mut key);
    key
}

fn read_key_file(path: &Path) -> Option<[u8; 32]> {
    let raw = fs::read_to_string(path).ok()?;
    decode_key_b64(raw.trim())
}

fn decode_key_b64(b64: &str) -> Option<[u8; 32]> {
    let bytes = B64.decode(b64).ok()?;
    if bytes.len() != 32 {
        return None;
    }
    let mut arr = [0u8; 32];
    arr.copy_from_slice(&bytes);
    Some(arr)
}

fn encrypt_entries(
    vault_key: &[u8; 32],
    entries: &BTreeMap<String, String>,
) -> CoreResult<EncryptedVaultEnvelope> {
    let plaintext = serde_json::to_vec(entries)?;
    let mut nonce_bytes = [0u8; 12];
    rand::thread_rng().fill_bytes(&mut nonce_bytes);
    let cipher = Aes256Gcm::new_from_slice(vault_key)
        .map_err(|_| CoreError::Sync("Chave local inválida.".into()))?;
    let ciphertext = cipher
        .encrypt(Nonce::from_slice(&nonce_bytes), plaintext.as_ref())
        .map_err(|_| CoreError::Sync("Falha ao criptografar credenciais locais.".into()))?;
    Ok(EncryptedVaultEnvelope {
        version: 2,
        cipher: "aes-256-gcm".to_string(),
        nonce: B64.encode(nonce_bytes),
        ciphertext: B64.encode(ciphertext),
    })
}

fn decrypt_entries(
    vault_key: &[u8; 32],
    env: &EncryptedVaultEnvelope,
) -> CoreResult<BTreeMap<String, String>> {
    let nonce_bytes = B64
        .decode(&env.nonce)
        .map_err(|_| CoreError::Sync("Cofre local corrompido.".into()))?;
    let ciphertext = B64
        .decode(&env.ciphertext)
        .map_err(|_| CoreError::Sync("Cofre local corrompido.".into()))?;
    if nonce_bytes.len() != 12 {
        return Err(CoreError::Sync("Cofre local inválido.".into()));
    }
    let cipher = Aes256Gcm::new_from_slice(vault_key)
        .map_err(|_| CoreError::Sync("Chave local inválida.".into()))?;
    let plaintext = cipher
        .decrypt(Nonce::from_slice(&nonce_bytes), ciphertext.as_ref())
        .map_err(|_| CoreError::Sync("Falha ao abrir cofre local.".into()))?;
    serde_json::from_slice(&plaintext).map_err(Into::into)
}

fn write_owner_only(path: &Path, bytes: &[u8]) -> CoreResult<()> {
    fs::write(path, bytes)
        .map_err(|e| CoreError::Sync(format!("Falha ao salvar credenciais locais: {e}")))?;

    #[cfg(unix)]
    {
        use std::os::unix::fs::PermissionsExt;
        let _ = fs::set_permissions(path, fs::Permissions::from_mode(0o600));
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn encrypts_secrets_at_rest_and_migrates_legacy_plaintext() {
        let dir = tempfile::tempdir().expect("tempdir");
        let secrets_path = dir.path().join("secrets.json");

        // Write legacy v1 plaintext secrets file.
        fs::write(&secrets_path, r#"{"osaldo.ai.api_key":"sk-legacy-secret-123"}"#)
            .expect("write legacy");

        // Opening migrates automatically to v2 AES-256-GCM ciphertext.
        let mut store = LocalSecretStore::open(dir.path()).expect("open migrated");
        assert_eq!(store.get(keys::AI_API_KEY), Some("sk-legacy-secret-123"));

        let on_disk = fs::read_to_string(&secrets_path).expect("read migrated");
        assert!(!on_disk.contains("sk-legacy-secret-123"));
        assert!(on_disk.contains("\"aes-256-gcm\""));

        // Additional writes persist encrypted and reload cleanly.
        store
            .set(keys::DRIVE_OAUTH_CREDENTIALS, "refresh-token-xyz".into())
            .expect("set oauth");
        let reopened = LocalSecretStore::open(dir.path()).expect("reopen");
        assert_eq!(reopened.get(keys::AI_API_KEY), Some("sk-legacy-secret-123"));
        assert_eq!(
            reopened.get(keys::DRIVE_OAUTH_CREDENTIALS),
            Some("refresh-token-xyz")
        );
    }
}
