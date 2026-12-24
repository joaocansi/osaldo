//! End-to-end encrypted multi-device sync engine (Argon2id + AES-256-GCM + Google Drive).

pub mod cipher;
pub mod drive;
pub mod oauth;
pub mod snapshot;
pub mod vector_clock;

pub use cipher::{SyncCipher, SyncKeyMaterial};
pub use drive::{GoogleDriveRemoteStore, RemoteMetadata, RemoteSnapshot};
pub use oauth::{
    build_android_redirect_uri, build_desktop_auth_url, exchange_authorization_code,
    generate_pkce_pair, is_valid_google_client_id, map_oauth_error, parse_oauth_callback_query,
    refresh_access_token, OAuthCredentials, PkcePair, DRIVE_SYNC_FILE_NAME,
    GOOGLE_DRIVE_APPDATA_SCOPE,
};
pub use snapshot::{SyncMergeResult, SyncSnapshotStore, SyncSnapshotV3, SYNC_RESET_MARKER_KEY};
pub use vector_clock::{compare_clocks, merge_clocks, tick_clock, ClockRelation};
