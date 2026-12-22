//! Google Drive v3 `appDataFolder` remote storage client.
//!
//! Stores a single encrypted binary file (`osaldo-sync-v1.bin`) inside the user's hidden
//! Google Drive app folder and uses optimistic version checks to prevent accidental overwrites
//! when two devices sync simultaneously.

use crate::core::error::{CoreError, CoreResult};
use crate::core::sync::oauth::DRIVE_SYNC_FILE_NAME;
use serde::Deserialize;

const MAX_SNAPSHOT_BYTES: usize = 50 * 1024 * 1024;

/// Encrypted snapshot fetched from Google Drive along with its remote file ID and version.
#[derive(Debug, Clone)]
pub struct RemoteSnapshot {
    pub file_id: String,
    pub bytes: Vec<u8>,
    pub version: String,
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

    /// Downloads the encrypted sync file if it exists, or returns `Ok(None)` on first sync.
    pub async fn download(&self) -> CoreResult<Option<RemoteSnapshot>> {
        let q = format!("name = '{}' and trashed = false", DRIVE_SYNC_FILE_NAME);
        let res = self
            .client
            .get("https://www.googleapis.com/drive/v3/files")
            .bearer_auth(&self.access_token)
            .query(&[
                ("spaces", "appDataFolder"),
                ("q", q.as_str()),
                ("pageSize", "2"),
                ("fields", "files(id,name,version)"),
            ])
            .send()
            .await
            .map_err(|_| CoreError::Sync("Sem conexão com o Google Drive.".into()))?;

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

        let media_url = format!(
            "https://www.googleapis.com/drive/v3/files/{}?alt=media",
            file_id
        );
        let media_res = self
            .client
            .get(media_url)
            .bearer_auth(&self.access_token)
            .send()
            .await
            .map_err(|_| CoreError::Sync("Falha ao baixar backup do Google Drive.".into()))?;
        Self::ensure_ok(&media_res)?;
        let bytes = media_res
            .bytes()
            .await
            .map_err(|_| CoreError::Sync("Falha ao ler conteúdo do backup.".into()))?
            .to_vec();

        Ok(Some(RemoteSnapshot {
            file_id,
            bytes,
            version,
        }))
    }

    /// Uploads encrypted bytes using optimistic version verification when updating an existing file.
    pub async fn upload(
        &self,
        bytes: &[u8],
        previous: Option<&RemoteSnapshot>,
    ) -> CoreResult<()> {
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
            .client
            .get(meta_url)
            .bearer_auth(&self.access_token)
            .send()
            .await
            .map_err(|_| CoreError::Sync("Sem conexão com o Google Drive.".into()))?;
        Self::ensure_ok(&meta_res)?;
        let meta: DriveFileEntry = meta_res
            .json()
            .await
            .map_err(|_| CoreError::Sync("Metadados remotos inválidos.".into()))?;
        if meta.version.as_deref() != Some(prev.version.as_str()) {
            return Err(CoreError::RemotePreconditionFailed);
        }

        let patch_url = format!(
            "https://www.googleapis.com/upload/drive/v3/files/{}?uploadType=media",
            prev.file_id
        );
        let patch_res = self
            .client
            .patch(patch_url)
            .bearer_auth(&self.access_token)
            .header("Content-Type", "application/octet-stream")
            .body(bytes.to_vec())
            .send()
            .await
            .map_err(|_| CoreError::Sync("Falha ao enviar atualização para o Drive.".into()))?;
        if patch_res.status().as_u16() == 412 {
            return Err(CoreError::RemotePreconditionFailed);
        }
        Self::ensure_ok(&patch_res)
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

    async fn create_multipart(&self, bytes: &[u8]) -> CoreResult<()> {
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

        let res = self
            .client
            .post("https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart")
            .bearer_auth(&self.access_token)
            .header(
                "Content-Type",
                format!("multipart/related; boundary={boundary}"),
            )
            .body(payload)
            .send()
            .await
            .map_err(|_| CoreError::Sync("Falha ao criar arquivo de backup no Drive.".into()))?;
        Self::ensure_ok(&res)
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
