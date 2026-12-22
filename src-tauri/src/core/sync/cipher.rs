//! Wire-compatible end-to-end encryption (Envelope v1: Argon2id + AES-256-GCM).
//!
//! ## Security Design
//! - A user-chosen passphrase (12–256 chars) is stretched via **Argon2id** with a random 16-byte salt
//!   into a 32-byte AES-256 symmetric key.
//! - Every encrypted upload uses a fresh 12-byte random nonce with **AES-256-GCM**, producing
//!   authenticated ciphertext plus a 16-byte authentication tag (`mac`).
//! - The JSON envelope matches Envelope v1 byte-for-byte, ensuring seamless sync compatibility
//!   across Desktop and Mobile devices.

use crate::core::error::{CoreError, CoreResult};
use aes_gcm::{
    aead::{Aead, KeyInit},
    Aes256Gcm, Nonce,
};
use argon2::{Algorithm, Argon2, Params, Version};
use base64::{engine::general_purpose::STANDARD as B64, Engine};
use rand::RngCore;
use serde::{Deserialize, Serialize};

/// Hard safety cap protecting against corrupted or maliciously huge remote snapshots (50 MB).
const MAX_SNAPSHOT_BYTES: usize = 50 * 1024 * 1024;
/// AES-256-GCM authentication tag length in bytes (128 bits).
const GCM_TAG_LEN: usize = 16;

/// Derived 32-byte encryption key together with the KDF parameters needed to re-encrypt.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SyncKeyMaterial {
    pub key_b64: String,
    pub salt_b64: String,
    pub memory: u32,
    pub iterations: u32,
    pub parallelism: u32,
}

impl SyncKeyMaterial {
    /// Decodes the 32-byte symmetric key from Base64.
    pub fn key_bytes(&self) -> CoreResult<[u8; 32]> {
        let decoded = B64
            .decode(&self.key_b64)
            .map_err(|_| CoreError::Crypto("Chave de criptografia armazenada inválida.".into()))?;
        decoded
            .try_into()
            .map_err(|_| CoreError::Crypto("Tamanho da chave AES-256 inválido.".into()))
    }
}

/// Wire format persisted inside `osaldo-sync-v1.bin` on Google Drive.
#[derive(Debug, Serialize, Deserialize)]
struct EncryptedEnvelopeV1 {
    version: u8,
    kdf: KdfHeader,
    cipher: CipherHeader,
    ciphertext: String,
    mac: String,
}

#[derive(Debug, Serialize, Deserialize)]
struct KdfHeader {
    name: String,
    salt: String,
    memory: u32,
    iterations: u32,
    parallelism: u32,
}

#[derive(Debug, Serialize, Deserialize)]
struct CipherHeader {
    name: String,
    nonce: String,
}

/// Stateless Argon2id + AES-256-GCM cipher helper.
#[derive(Debug, Clone)]
pub struct SyncCipher {
    /// Argon2 memory cost in KiB (default: 19 MiB = 19,456 KiB, OWASP baseline).
    pub default_memory_kib: u32,
    pub default_iterations: u32,
    pub default_parallelism: u32,
}

impl Default for SyncCipher {
    fn default() -> Self {
        Self {
            default_memory_kib: 19_456,
            default_iterations: 2,
            default_parallelism: 1,
        }
    }
}

impl SyncCipher {
    /// Derives a brand-new symmetric key with a fresh cryptographic 16-byte salt.
    pub fn derive_new(&self, password: &str) -> CoreResult<SyncKeyMaterial> {
        Self::validate_password(password)?;
        let mut salt = [0u8; 16];
        rand::thread_rng().fill_bytes(&mut salt);
        let key = self.run_argon2id(
            password,
            &salt,
            self.default_memory_kib,
            self.default_iterations,
            self.default_parallelism,
        )?;
        Ok(SyncKeyMaterial {
            key_b64: B64.encode(key),
            salt_b64: B64.encode(salt),
            memory: self.default_memory_kib,
            iterations: self.default_iterations,
            parallelism: self.default_parallelism,
        })
    }

    /// Re-derives the symmetric key matching the salt & KDF settings embedded in an existing envelope.
    pub fn derive_from_envelope(
        &self,
        password: &str,
        encrypted: &[u8],
    ) -> CoreResult<SyncKeyMaterial> {
        Self::validate_password(password)?;
        let env = Self::decode_envelope(encrypted)?;
        Self::validate_kdf_params(env.kdf.memory, env.kdf.iterations, env.kdf.parallelism)?;
        let salt = B64
            .decode(&env.kdf.salt)
            .map_err(|_| CoreError::Crypto("Salt criptográfico inválido no arquivo.".into()))?;
        let key = self.run_argon2id(
            password,
            &salt,
            env.kdf.memory,
            env.kdf.iterations,
            env.kdf.parallelism,
        )?;
        Ok(SyncKeyMaterial {
            key_b64: B64.encode(key),
            salt_b64: env.kdf.salt,
            memory: env.kdf.memory,
            iterations: env.kdf.iterations,
            parallelism: env.kdf.parallelism,
        })
    }

    /// Encrypts `plaintext` with AES-256-GCM and packs it into an Envelope v1 JSON byte buffer.
    pub fn encrypt(&self, plaintext: &[u8], material: &SyncKeyMaterial) -> CoreResult<Vec<u8>> {
        let key = material.key_bytes()?;
        let cipher = Aes256Gcm::new_from_slice(&key)
            .map_err(|_| CoreError::Crypto("Falha ao inicializar cifra AES-256.".into()))?;

        let mut nonce_bytes = [0u8; 12];
        rand::thread_rng().fill_bytes(&mut nonce_bytes);
        let nonce = Nonce::from_slice(&nonce_bytes);

        // `aes-gcm` appends the 16-byte authentication tag (`mac`) to the end of the ciphertext.
        // We split them apart to preserve exact Envelope v1 JSON wire compatibility.
        let combined = cipher
            .encrypt(nonce, plaintext)
            .map_err(|_| CoreError::Crypto("Falha ao criptografar os dados.".into()))?;

        let split_at = combined.len() - GCM_TAG_LEN;
        let (ciphertext, mac) = combined.split_at(split_at);

        let envelope = EncryptedEnvelopeV1 {
            version: 1,
            kdf: KdfHeader {
                name: "argon2id".to_string(),
                salt: material.salt_b64.clone(),
                memory: material.memory,
                iterations: material.iterations,
                parallelism: material.parallelism,
            },
            cipher: CipherHeader {
                name: "aes-256-gcm".to_string(),
                nonce: B64.encode(nonce_bytes),
            },
            ciphertext: B64.encode(ciphertext),
            mac: B64.encode(mac),
        };
        Ok(serde_json::to_vec(&envelope)?)
    }

    /// Authenticates and decrypts an Envelope v1 buffer back to plaintext bytes.
    pub fn decrypt(&self, encrypted: &[u8], material: &SyncKeyMaterial) -> CoreResult<Vec<u8>> {
        let env = Self::decode_envelope(encrypted)?;
        if material.salt_b64 != env.kdf.salt {
            return Err(CoreError::Crypto(
                "Chave de criptografia incompatível com o backup remoto.".into(),
            ));
        }

        let key = material.key_bytes()?;
        let cipher = Aes256Gcm::new_from_slice(&key)
            .map_err(|_| CoreError::Crypto("Falha ao inicializar cifra AES-256.".into()))?;

        let nonce_raw = B64
            .decode(&env.cipher.nonce)
            .map_err(|_| CoreError::Crypto("Nonce inválido no arquivo criptografado.".into()))?;
        if nonce_raw.len() != 12 {
            return Err(CoreError::Crypto("Tamanho de nonce inválido.".into()));
        }
        let mut combined = B64
            .decode(&env.ciphertext)
            .map_err(|_| CoreError::Crypto("Ciphertext inválido.".into()))?;
        let mac = B64
            .decode(&env.mac)
            .map_err(|_| CoreError::Crypto("Tag de autenticação inválida.".into()))?;
        combined.extend_from_slice(&mac);

        cipher
            .decrypt(Nonce::from_slice(&nonce_raw), combined.as_slice())
            .map_err(|_| {
                CoreError::Crypto(
                    "Senha incorreta ou backup corrompido. Verifique sua frase-secreta.".into(),
                )
            })
    }

    fn run_argon2id(
        &self,
        password: &str,
        salt: &[u8],
        memory_kib: u32,
        iterations: u32,
        parallelism: u32,
    ) -> CoreResult<[u8; 32]> {
        let params = Params::new(memory_kib, iterations, parallelism, Some(32))
            .map_err(|_| CoreError::Crypto("Parâmetros de derivação inválidos.".into()))?;
        let argon2 = Argon2::new(Algorithm::Argon2id, Version::V0x13, params);
        let mut output = [0u8; 32];
        argon2
            .hash_password_into(password.as_bytes(), salt, &mut output)
            .map_err(|_| CoreError::Crypto("Falha ao derivar chave de criptografia.".into()))?;
        Ok(output)
    }

    fn decode_envelope(encrypted: &[u8]) -> CoreResult<EncryptedEnvelopeV1> {
        if encrypted.len() > MAX_SNAPSHOT_BYTES {
            return Err(CoreError::Crypto("Backup acima do limite de 50 MB.".into()));
        }
        let env: EncryptedEnvelopeV1 = serde_json::from_slice(encrypted)
            .map_err(|_| CoreError::Crypto("Arquivo de sincronização inválido.".into()))?;
        if env.version != 1 {
            return Err(CoreError::Crypto(
                "Versão de criptografia não suportada.".into(),
            ));
        }
        Ok(env)
    }

    fn validate_password(password: &str) -> CoreResult<()> {
        let len = password.chars().count();
        if !(12..=256).contains(&len) {
            return Err(CoreError::Validation(
                "A frase-secreta deve ter entre 12 e 256 caracteres.".into(),
            ));
        }
        Ok(())
    }

    fn validate_kdf_params(memory: u32, iterations: u32, parallelism: u32) -> CoreResult<()> {
        if !(8192..=131_072).contains(&memory)
            || !(1..=10).contains(&iterations)
            || !(1..=4).contains(&parallelism)
        {
            return Err(CoreError::Crypto(
                "Parâmetros criptográficos fora dos limites seguros.".into(),
            ));
        }
        Ok(())
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn roundtrips_encrypt_decrypt_and_rejects_wrong_password() {
        let cipher = SyncCipher {
            default_memory_kib: 8192,
            default_iterations: 1,
            default_parallelism: 1,
        };
        let material = cipher.derive_new("minha-frase-secreta-segura-2026").unwrap();
        let payload = br#"{"schemaVersion":3,"accounts":[]}"#;

        let encrypted = cipher.encrypt(payload, &material).unwrap();
        let decrypted = cipher.decrypt(&encrypted, &material).unwrap();
        assert_eq!(decrypted, payload);

        let re_derived = cipher
            .derive_from_envelope("minha-frase-secreta-segura-2026", &encrypted)
            .unwrap();
        assert_eq!(cipher.decrypt(&encrypted, &re_derived).unwrap(), payload);

        let wrong = cipher
            .derive_from_envelope("outra-frase-completamente-errada", &encrypted)
            .unwrap();
        assert!(cipher.decrypt(&encrypted, &wrong).is_err());
    }
}
