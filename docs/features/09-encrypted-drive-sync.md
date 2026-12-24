# 09 — Encrypted Google Drive Sync (E2EE)

## 1. Overview
Optional end-to-end encrypted backup and multi-device synchronization stored in the user's own Google Drive `appDataFolder` (`osaldo-sync-v1.bin`), using zero-knowledge client-side encryption (AES-256) so Google never sees financial data.

## 2. Business Rules (`src-tauri/src/core/sync/`)
- **Wire-Compatible Encryption Envelope (`version: 1`):**
  - **Passphrase:** `12..256` characters (validated strictly before key derivation).
  - **KDF:** `argon2id` (`memory: 19456` KiB, `iterations: 2`, `parallelism: 1`, `hashLength: 32`, random 16-byte salt). Bounds enforced when reading remote envelopes: `memory 8192..131072`, `iterations 1..10`, `parallelism 1..4`.
  - **Cipher:** `aes-256-gcm` (12-byte random nonce, 16-byte authentication tag `mac`).
  - **Size Guard:** Reject remote snapshots `> 50 MB`.
- **Snapshot Format (`schemaVersion: 3`):**
  - Contains `schemaVersion`, optional `resetId`, `exportedAt`, and arrays for `accounts`, `transactions`, `budgets`, `recurrences`, `preferences` (`synchronizable = true` only), and `tombstones`.
  - Secrets (AI API keys, OAuth tokens, derived sync key) are NEVER included in snapshots.
- **CRDT-Style Merge (`SyncSnapshotStore`):**
  - Per-entity **Vector Clocks** determine causality (`local > remote`, `remote > local`, or `concurrent`).
  - Deletions propagate via **Tombstones** so deleted items do not resurrect.
  - Remote `resetId` changes reset local tables cleanly before merging.
- **Cross-Platform Interoperability:**
  - Desktop Classic (Linux / Windows / macOS) and Mobile Classic (Android) share the exact same Rust core, envelope format, and `appDataFolder` file when configured in the same Google Cloud project.

## 3. OAuth & Platform Flows (Tauri 2 + Rust Core)
- **Credentials Loading (Zero Secrets in Git):**
  - Configured via `.env.local` (gitignored, documented in `.env.example`) or process environment variables.
  - `src-tauri/build.rs` embeds `SALDO_GOOGLE_DESKTOP_CLIENT_ID`, `SALDO_GOOGLE_DESKTOP_CLIENT_SECRET`, and `SALDO_GOOGLE_ANDROID_CLIENT_ID` at compile time as fallbacks for release binaries and Android APKs.
  - `src-tauri/gen/android/app/build.gradle.kts` derives `manifestPlaceholders["googleAndroidOAuthScheme"]` (`com.googleusercontent.apps.<prefix>`) directly from `.env.local` or `GOOGLE_ANDROID_CLIENT_ID` so the Client ID is never committed to `tauri.conf.json` or `AndroidManifest.xml`.
- **Desktop Flow (`src-tauri/src/commands/sync.rs`):**
  - Loopback OAuth 2.0 + PKCE (`S256`) on ephemeral `http://127.0.0.1:<port>/callback`, opening the user's system browser via `tauri-plugin-opener`.
  - Uses `GOOGLE_DESKTOP_CLIENT_ID` + `GOOGLE_DESKTOP_CLIENT_SECRET` (OAuth client type: *Desktop app*).
- **Android Flow (`MainActivity.kt` + `useAndroidOAuthBridge.ts` + `src-tauri/src/commands/sync.rs`):**
  - OAuth 2.0 + PKCE (`S256`) with Google's official reverse Client ID redirect URI (`com.googleusercontent.apps.<prefix>:/oauth2redirect`) and **no client secret** (OAuth client type: *Android*, package `app.saldo.classic` + signing keystore SHA-1).
  - Opens Google consent screen inside native **Chrome Custom Tabs** (`androidx.browser:browser:1.8.0`) via `@JavascriptInterface` (`__SALDO_ANDROID_OAUTH__`, preserved in `proguard-saldo-oauth.pro`).
  - Captures the redirect intent in `MainActivity.onNewIntent` (`singleTask`), returns the callback URI to Rust via `complete_oauth_callback`, and cancels cleanly if the user closes Custom Tabs with Back/`X`.
- **Automatic Token Refresh:**
  - Both Desktop and Android persist `refresh_token` in local secret storage and refresh expired access tokens automatically with their platform-specific client credentials before syncing.
- **Automatic Sync Lifecycle (`useSaldoApp.ts` + `SyncExecutionLock`):**
  - Runs automatically on startup when connected and `autoSync` is enabled.
  - Marks local changes as `pending` (`sync.dirty = "1"`) and triggers debounced background sync (`2s`) after any account, transaction, budget, or preference mutation.
  - Pulls remote changes on app resume / window focus (`60s` cooldown) and flushes pending edits when moving to background (`visibilitychange` / `pagehide`).
  - **Production Bandwidth & Quota Optimization:** checks only `files.list` (`head_metadata`) first — skips both download and upload when `remote.version == sync.last_remote_version` and `sync.dirty == "0"` (**1 HTTP call**), skips upload on pull-only syncs (**2 HTTP calls**), and skips download on push-only syncs. Retries `429` / `503` responses with exponential backoff (respecting `Retry-After`).
  - Serializes outbound syncs via Rust `SyncExecutionLock` with automatic 1-retry on Drive `412` optimistic version conflict.
  - Propagates `empty_reset_snapshot(reset_id)` to Drive during `factory_reset` before disconnecting so linked devices clear old data instead of resurrecting it.

## 4. UI Specifications
| Target | Experience |
| --- | --- |
| **Desktop Classic** | Sync panel in `Configurações` (`Conectar Google Drive` / `Sincronizar agora` / `Desconectar`) + `DriveSyncModal` passphrase dialog + live status in bottom status bar. |
| **Mobile Classic** | Sync section in `Configurações` with `DriveSyncModal` (adaptive bottom sheet) and live status badge. |

## 5. Acceptance Criteria
- [x] Desktop loopback OAuth and Android Chrome Custom Tabs OAuth share the same Rust PKCE, token exchange, refresh, and E2EE merge pipeline.
- [x] Wrong passphrase fails MAC authentication cleanly without corrupting local SQLite.
- [x] Deleted items stay deleted across synced devices via tombstones.
- [x] Factory reset propagates via `resetId` without resurrecting old data.
