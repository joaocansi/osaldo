//! Google Drive v3 `appDataFolder` remote storage client.
//!
//! Stores a single encrypted binary file (`osaldo-sync-v1.bin`) inside the user's hidden
//! Google Drive app folder, supports lightweight version checks (`head_metadata`) to avoid
//! redundant downloads/uploads, retries `429`/`503` responses with exponential backoff, and
//! uses optimistic version checks to prevent accidental overwrites across devices.

use crate::core::error::{CoreError, CoreResult};
use crate::core::sync::oauth::DRIVE_SYNC_FILE_NAME;
use serde::Deserialize;
use tokio::time::{sleep, Duration};

const MAX_SNAPSHOT_BYTES: usize = 50 * 1024 * 1024;
const MAX_RETRY_ATTEMPTS: usize = 2;

/// Lightweight metadata for the remote encrypted backup file (`files.list` only, no media body).
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct RemoteMetadata {
    pub file_id: String,
    pub version: String,
}

/// Encrypted snapshot fetched from Google Drive along with its remote file ID and version.
#[derive(Debug, Clone)]
pub struct RemoteSnapshot {
    pub file_id: String,
    pub bytes: Vec<u8>,
    pub version: String,
}

impl RemoteSnapshot {
    pub fn metadata(&self) -> RemoteMetadata {
        RemoteMetadata {
            file_id: self.file_id.clone(),
            version: self.version.clone(),
        }
    }
}

/// Async HTTP client targeting Google Drive API v3 (`appDataFolder` space).
pub struct GoogleDriveRemoteStore {
    access_token: String,
    client: reqwest::Client,
}

#[derive(Debug, Deserialize)]
struct DriveFileEntry {
    id: Option<String>,
    version: Option<String>,
}

#[derive(Debug, Deserialize)]
struct DriveListResponse {
    files: Option<Vec<DriveFileEntry>>,
}

#[derive(Debug, Deserialize)]
struct DriveAboutResponse {
    user: Option<DriveAboutUser>,
}

#[derive(Debug, Deserialize)]
struct DriveAboutUser {
    #[serde(rename = "emailAddress")]
    email_address: Option<String>,
}

impl GoogleDriveRemoteStore {
    pub fn new(access_token: String) -> Self {
        Self {
            access_token,
            client: reqwest::Client::new(),
        }
    }

    /// Checks only remote file ID and version in `appDataFolder` (1 lightweight HTTP request).
    pub async fn head_metadata(&self) -> CoreResult<Option<RemoteMetadata>> {
        let q = format!("name = '{}' and trashed = false", DRIVE_SYNC_FILE_NAME);
        let res = self
            .send_with_retry(
                || {
                    self.client
                        .get("https://www.googleapis.com/drive/v3/files")
                        .bearer_auth(&self.access_token)
                        .query(&[
                            ("spaces", "appDataFolder"),
                            ("q", q.as_str()),
                            ("pageSize", "2"),
                            ("fields", "files(id,name,version)"),
                        ])
                },
                "Sem conexão com o Google Drive.",
            )
            .await?;

        Self::ensure_ok(&res)?;
        let list: DriveListResponse = res
            .json()
            .await
            .map_err(|_| CoreError::Sync("Resposta inválida do Google Drive.".into()))?;
        let files = list.files.unwrap_or_default();
        if files.len() > 1 {
            return Err(CoreError::Sync(
                "Há mais de um backup do Saldo no Google Drive.".into(),
            ));
        }

        let Some(file) = files.into_iter().next() else {
            return Ok(None);
        };
        let file_id = file
            .id
            .ok_or_else(|| CoreError::Sync("Arquivo remoto sem identificador.".into()))?;
        let version = file
            .version
            .ok_or_else(|| CoreError::Sync("Versão do backup remoto indisponível.".into()))?;
        Ok(Some(RemoteMetadata { file_id, version }))
    }

    /// Downloads the encrypted media bytes for a previously discovered [`RemoteMetadata`].
    pub async fn download_by_metadata(&self, meta: &RemoteMetadata) -> CoreResult<RemoteSnapshot> {
        let media_url = format!(
            "https://www.googleapis.com/drive/v3/files/{}?alt=media",
            meta.file_id
        );
        let media_res = self
            .send_with_retry(
                || self.client.get(&media_url).bearer_auth(&self.access_token),
                "Falha ao baixar backup do Google Drive.",
            )
            .await?;
        Self::ensure_ok(&media_res)?;
        let bytes = media_res
            .bytes()
            .await
            .map_err(|_| CoreError::Sync("Falha ao ler conteúdo do backup.".into()))?
            .to_vec();

        Ok(RemoteSnapshot {
            file_id: meta.file_id.clone(),
            bytes,
            version: meta.version.clone(),
        })
    }

    /// Downloads the encrypted sync file if it exists, or returns `Ok(None)` on first sync.
    pub async fn download(&self) -> CoreResult<Option<RemoteSnapshot>> {
        let Some(meta) = self.head_metadata().await? else {
            return Ok(None);
        };
        Ok(Some(self.download_by_metadata(&meta).await?))
    }

    /// Uploads encrypted bytes using optimistic version verification when updating an existing file,
    /// returning the updated remote Drive `version` identifier.
    pub async fn upload(
        &self,
        bytes: &[u8],
        previous: Option<&RemoteMetadata>,
    ) -> CoreResult<String> {
        if bytes.len() > MAX_SNAPSHOT_BYTES {
            return Err(CoreError::Sync("Backup acima do limite de 50 MB.".into()));
        }
        let Some(prev) = previous else {
            return self.create_multipart(bytes).await;
        };

        // Check remote version before patching to prevent silent overwrites.
        let meta_url = format!(
            "https://www.googleapis.com/drive/v3/files/{}?fields=id,version",
            prev.file_id
        );
        let meta_res = self
            .send_with_retry(
                || self.client.get(&meta_url).bearer_auth(&self.access_token),
                "Sem conexão com o Google Drive.",
            )
            .await?;
        Self::ensure_ok(&meta_res)?;
        let meta: DriveFileEntry = meta_res
            .json()
            .await
            .map_err(|_| CoreError::Sync("Metadados remotos inválidos.".into()))?;
        if meta.version.as_deref() != Some(prev.version.as_str()) {
            return Err(CoreError::RemotePreconditionFailed);
        }

        let patch_url = format!(
            "https://www.googleapis.com/upload/drive/v3/files/{}?uploadType=media&fields=id,version",
            prev.file_id
        );
        let patch_res = self
            .send_with_retry(
                || {
                    self.client
                        .patch(&patch_url)
                        .bearer_auth(&self.access_token)
                        .header("Content-Type", "application/octet-stream")
                        .body(bytes.to_vec())
                },
                "Falha ao enviar atualização para o Drive.",
            )
            .await?;
        if patch_res.status().as_u16() == 412 {
            return Err(CoreError::RemotePreconditionFailed);
        }
        Self::ensure_ok(&patch_res)?;
        let updated: DriveFileEntry = patch_res
            .json()
            .await
            .unwrap_or(DriveFileEntry {
                id: Some(prev.file_id.clone()),
                version: None,
            });
        Ok(updated.version.unwrap_or_else(|| prev.version.clone()))
    }

    /// Fetches the connected Google account email for display in Settings.
    pub async fn fetch_account_email(&self) -> Option<String> {
        let res = self
            .client
            .get("https://www.googleapis.com/drive/v3/about?fields=user(emailAddress)")
            .bearer_auth(&self.access_token)
            .send()
            .await
            .ok()?;
        if !res.status().is_success() {
            return None;
        }
        let parsed: DriveAboutResponse = res.json().await.ok()?;
        parsed.user.and_then(|u| u.email_address)
    }

    async fn create_multipart(&self, bytes: &[u8]) -> CoreResult<String> {
        let boundary = format!("saldo-{}", uuid::Uuid::new_v4().simple());
        let metadata = serde_json::json!({
            "name": DRIVE_SYNC_FILE_NAME,
            "parents": ["appDataFolder"],
            "mimeType": "application/octet-stream"
        });
        let mut payload = Vec::with_capacity(bytes.len() + 256);
        payload.extend_from_slice(
            format!(
                "--{boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n{metadata}\r\n--{boundary}\r\nContent-Type: application/octet-stream\r\n\r\n"
            )
            .as_bytes(),
        );
        payload.extend_from_slice(bytes);
        payload.extend_from_slice(format!("\r\n--{boundary}--\r\n").as_bytes());
        let content_type = format!("multipart/related; boundary={boundary}");

        let res = self
            .send_with_retry(
                || {
                    self.client
                        .post("https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,version")
                        .bearer_auth(&self.access_token)
                        .header("Content-Type", &content_type)
                        .body(payload.clone())
                },
                "Falha ao criar arquivo de backup no Drive.",
            )
            .await?;
        Self::ensure_ok(&res)?;
        let created: DriveFileEntry = res.json().await.unwrap_or(DriveFileEntry {
            id: None,
            version: None,
        });
        Ok(created.version.unwrap_or_else(|| "1".to_string()))
    }

    /// Executes a request with bounded exponential backoff on HTTP `429` / `503` responses.
    async fn send_with_retry<F>(
        &self,
        make_request: F,
        network_error_msg: &str,
    ) -> CoreResult<reqwest::Response>
    where
        F: Fn() -> reqwest::RequestBuilder,
    {
        for attempt in 0..=MAX_RETRY_ATTEMPTS {
            let res = make_request()
                .send()
                .await
                .map_err(|_| CoreError::Sync(network_error_msg.to_string()))?;
            let status = res.status().as_u16();
            if (status == 429 || status == 503) && attempt < MAX_RETRY_ATTEMPTS {
                let wait = retry_delay_from_response(&res, attempt);
                sleep(wait).await;
                continue;
            }
            return Ok(res);
        }
        Err(CoreError::Sync(network_error_msg.to_string()))
    }

    fn ensure_ok(res: &reqwest::Response) -> CoreResult<()> {
        if res.status().is_success() {
            return Ok(());
        }
        let code = res.status().as_u16();
        let msg = match code {
            401 => "A sessão do Google Drive expirou. Reconecte sua conta.",
            403 => "Permissão negada no Google Drive. Verifique a autorização da conta.",
            404 => "Backup não encontrado no Google Drive.",
            429 => "Muitas tentativas no Google Drive. Aguarde alguns instantes.",
            500..=599 => "O Google Drive está temporariamente indisponível.",
            _ => "Erro inesperado ao sincronizar com o Google Drive.",
        };
        Err(CoreError::Sync(msg.to_string()))
    }
}

fn retry_delay_from_response(res: &reqwest::Response, attempt: usize) -> Duration {
    if let Some(secs) = res
        .headers()
        .get(reqwest::header::RETRY_AFTER)
        .and_then(|v| v.to_str().ok())
        .and_then(|s| s.trim().parse::<u64>().ok())
    {
        return Duration::from_secs(secs.clamp(1, 10));
    }
    match attempt {
        0 => Duration::from_millis(1000),
        _ => Duration::from_millis(2500),
    }
}
