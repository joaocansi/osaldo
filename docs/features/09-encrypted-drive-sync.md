# 09 — Encrypted Google Drive Sync (E2EE)

## 1. Overview
Optional end-to-end encrypted backup and multi-device synchronization stored in the user's own Google Drive `appDataFolder`, using zero-knowledge client-side encryption so Google never sees financial data.

## 2. Business Rules (`@saldo/core`)
- **Wire-Compatible Encryption Envelope (`version: 1`):**
  - **Passphrase:** `12..256` characters (validated strictly before key derivation).
  - **KDF:** `argon2id` (`memory: 19456` KiB, `iterations: 2`, `parallelism: 1`, `hashLength: 32`, random 16-byte salt). Bounds enforced when reading remote envelopes: `memory 8192..131072`, `iterations 1..10`, `parallelism 1..4`.
  - **Cipher:** `aes-256-gcm` (12-byte random nonce, 16-byte authentication tag `mac`).
  - **Envelope JSON:**
    ```json
    {
      "version": 1,
      "kdf": { "name": "argon2id", "salt": "<b64>", "memory": 19456, "iterations": 2, "parallelism": 1 },
      "cipher": { "name": "aes-256-gcm", "nonce": "<b64>" },
      "ciphertext": "<b64>",
      "mac": "<b64>"
    }
    ```
  - **Size Guard:** Reject remote snapshots `> 50 MB`.
- **Snapshot Format (`schemaVersion: 3`):**
  - Contains `schemaVersion`, optional `resetId`, `exportedAt`, and arrays for `accounts`, `transactions`, `budgets`, `recurrences`, `preferences` (`synchronizable = true` only), and `tombstones`.
  - Secrets (AI API keys, OAuth tokens, derived sync key) are NEVER included in snapshots.
- **CRDT-Style Merge (`SyncSnapshotStore`):**
  - Per-entity **Vector Clocks** determine causality (`local > remote`, `remote > local`, or `concurrent`).
  - Deletions propagate via **Tombstones** so deleted items do not resurrect.
  - Concurrent conflicting writes are recorded in `sync_conflicts` for transparency.
  - **Remote Reset Propagation:** If remote `resetId` differs from local `sync.reset_id`, local tables are reset cleanly before merging.
- **Account Change Safety:**
  - Switching Google accounts throws `AccountChangeConfirmationRequired(previous, next)` so UI prompts the user before overwriting/merging with a different Drive account.
- **Cross-Interface Interoperability:**
  - Classic Desktop, Modern Desktop, Classic Mobile, Modern Mobile, and existing Flutter installs share the exact same envelope + snapshot contract.

## 3. OAuth & Platform Adapters
- **Credentials Loading (Zero Secrets in Repo):**
  - Desktop (`apps/desktop/electron/oauth-loopback.cjs`): automatically loads `GOOGLE_DESKTOP_CLIENT_ID` and `GOOGLE_DESKTOP_CLIENT_SECRET` from environment, `.env.local`, or Flutter's drop-in `dart_defines.local.json` at the repo root.
  - Mobile (`apps/mobile/src/adapters/mobile-oauth-config.ts`): loads `GOOGLE_ANDROID_SERVER_CLIENT_ID` (Web Client ID in the same GCP project).
  - Template provided in `.env.example`; `.env.local` and `dart_defines*.local.json` are gitignored.
- **Desktop Flow:** Electron main-process Loopback OAuth 2.0 + PKCE (`S256`) on `127.0.0.1:<ephemeral>/oauth2/callback`, OS-encrypted token & sync-key storage via Electron `safeStorage`, automatic refresh token renewal.
- **Mobile Flow:** React Native `MobileDriveAuthAdapter` with 50-minute token cache (`MobileDriveTokenStore`) and pluggable native Google Sign-In bridge (`drive.appdata` scope).
- **Universal E2EE Crypto:** `NobleCryptoAdapter` (pure-TS RFC 9106 Argon2id + AES-256-GCM) wire-compatible with Flutter's `osaldo-sync-v1.bin` Envelope v1 backups.
- **Ports & Hooks:** `DriveAuthAdapter`, `CryptoAdapter`, `SecretStoreAdapter`, `GoogleDriveRemoteStore`, `SyncKeyManager`, `SyncEngine`, `DriveSyncController`, and `useDriveSync()`.

## 4. UI Specifications (All 4 Targets)
| Target | Experience |
| --- | --- |
| **Desktop Classic** | `SINCRONIZAÇÃO CRIPTOGRAFADA (GOOGLE DRIVE)` panel in `Configurações` (`Conectar Drive` / `Sincronizar agora` / `Desconectar`) + sharp `3px` passphrase prompt & account-change confirmation dialogs + live status in bottom 26px status bar. |
| **Desktop Modern** | Dedicated Sync card in `Configurações` with status pill, connect/sync/disconnect buttons, and passphrase modal. |
| **Mobile Classic** | Compact Sync section in `Configurações` with passphrase modal and status indicator. |
| **Mobile Modern** | Sync card in `Configurações` + onboarding restore flow. |

## 5. Figma Reference
- Page `05 Shared Flows`: `Sync / Passphrase Modal`, `Sync / Account Change Confirm`, `Settings / Sync Panel (All 4 Targets)`.

## 6. Acceptance Criteria
- [ ] A snapshot exported by Flutter or Electron Classic decrypts and merges cleanly on React Native Modern (and vice versa).
- [ ] Wrong passphrase fails MAC authentication cleanly without corrupting local SQLite.
- [ ] Deleted items stay deleted across synced devices via tombstones.
- [ ] Factory reset propagates via `resetId` without resurrecting old data.
