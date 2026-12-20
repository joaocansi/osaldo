# Monorepo & Shared Core Architecture (Ports & Adapters)

## 1. Target Monorepo Layout

```text
saldo/
├── AGENTS.md                        # Mandatory rules for AI agents & contributors
├── docs/                            # Feature specs, architecture docs, Figma spec
│   ├── README.md                    # Master Feature Registry
│   ├── architecture/
│   ├── design/
│   ├── features/
│   └── templates/
├── packages/
│   ├── core/                        # 100% pure TypeScript business logic & ports
│   │   ├── src/
│   │   │   ├── ports/               # Adapter interfaces (DB, Crypto, Secrets, OAuth, Voice, Export)
│   │   │   ├── domain/              # Entities, value objects, constants, money/date utils
│   │   │   ├── finance/             # Accounts, Cards, Invoices, Transactions, Recurrences, Budgets, Analytics
│   │   │   ├── ai/                  # Gateway, AssistantService, ToolRegistry, ChartSnapshotBuilder
│   │   │   ├── sync/                # VectorClock, SyncCipher, SyncSnapshotStore, SyncEngine
│   │   │   ├── settings/            # Preferences, AppearanceSettings, FactoryResetService
│   │   │   └── store/               # Reactive observable store for React hooks
│   │   └── tests/                   # Comprehensive Vitest suite (100% pure unit tests)
│   ├── shared-hooks/                # Platform-agnostic React hooks consuming @saldo/core
│   │   └── src/                     # useFinance, useLedger, useCards, useBudgets, useSync, useAssistant
│   └── design-tokens/               # Shared color/typography/spacing tokens (Classic & Modern, Light & Dark)
├── apps/
│   ├── desktop/                     # Electron + React (Vite + TypeScript)
│   │   ├── electron/                # Main process, IPC bridge, SQLite, safeStorage, OAuth loopback
│   │   └── src/
│   │       ├── adapters/            # Electron implementations of @saldo/core ports
│   │       └── shells/
│   │           ├── classic/         # Ledger Classic Desktop UI
│   │           └── modern/          # Modern Desktop UI
│   └── mobile/                      # React Native (TypeScript)
│       └── src/
│           ├── adapters/            # RN implementations of @saldo/core ports
│           └── shells/
│               ├── classic/         # Ledger Classic Mobile UI
│               └── modern/          # Modern Mobile UI
```

---

## 2. Hexagonal Core & Platform Adapters (`packages/core/src/ports/`)

`packages/core` MUST remain runtime-agnostic (zero imports from `react`, `react-native`, `electron`, `fs`, or browser globals). Every external capability enters through an adapter interface:

| Port Interface | Responsibility | Electron Adapter | React Native Adapter |
| --- | --- | --- | --- |
| `DatabaseAdapter` | SQLite queries, transactions, migrations | `better-sqlite3` (in Electron main via typed IPC or worker) | `op-sqlite` or `expo-sqlite` |
| `SecretStoreAdapter` | Store AI API keys, OAuth tokens, derived sync key material | Electron `safeStorage` + encrypted local store | `react-native-keychain` / `expo-secure-store` |
| `CryptoAdapter` | Argon2id KDF + AES-256-GCM + CSPRNG | Node `crypto` + `@node-rs/argon2` (or `argon2`) | Native Argon2id + AES-256-GCM module |
| `DriveAuthAdapter` | Google OAuth 2.0 (`drive.appdata` scope) | Localhost loopback PKCE + system browser | Native Google Sign-In SDK |
| `HttpAdapter` | HTTP client for OpenAI-compatible AI & Drive REST API | `fetch` (Node/Electron) | `fetch` (React Native) |
| `VoiceRecorderAdapter` | Capture audio clips & transcribe via Whisper/compatible endpoint | Web `MediaRecorder` API | Native RN audio recorder (`react-native-audio-recorder-player` / `expo-av`) |
| `FileExportAdapter` | Copy CSV to clipboard or save to disk | Electron `clipboard` / `dialog.showSaveDialog` | RN `Clipboard` / `Share` sheet |

---

## 3. Generic Interoperable Data Model (SQLite & Sync)

All financial data is **100% UI-agnostic**: Classic and Modern shells read and write the exact same SQLite tables and Drive sync snapshots.

### 3.1 Core SQLite Tables
1. `accounts` — `id`, `name`, `kind`, `opening_balance_cents`, `credit_limit_cents`, `closing_day`, `due_day`, `archived`, `card_brand`, `last_four_digits`, `card_style`, `updated_at`, `deleted_at`, `origin_device_id`, `vector_clock`
2. `transactions` — `id`, `name`, `category`, `amount_cents`, `transaction_date`, `due_date`, `type`, `account_id`, `target_account_id`, `status`, `notes`, `recurrence`, `series_id`, `installment_group_id`, `installment_number`, `installment_count`, `updated_at`, `deleted_at`, `origin_device_id`, `vector_clock`
3. `budgets` — `id`, `category`, `limit_cents`, `updated_at`, `deleted_at`, `origin_device_id`, `vector_clock`
4. `recurrence_rules` — `id`, `transaction_template_json`, `frequency`, `status`, `starts_on`, `ends_on`, `updated_at`, `deleted_at`, `origin_device_id`, `vector_clock`
5. `preferences` — `key`, `value_json`, `synchronizable`, `updated_at`, `origin_device_id`, `vector_clock`
6. `sync_metadata` — `key`, `value` (stores `sync.reset_id`, device ID, last sync timestamp)
7. `tombstones` — `entity_type`, `entity_id`, `deleted_at`, `origin_device_id`, `vector_clock`
8. `sync_conflicts` — `id`, `entity_type`, `entity_id`, `local_json`, `remote_json`, `created_at`
9. `ai_conversations` & `ai_messages` — local chat history (not synced by default)
10. `ai_tool_audit` — local audit log of AI tool executions (`tool_name`, `risk`, `arguments_summary`, `success`, `created_at`)

### 3.2 Money & Precision Invariant
- All monetary values MUST be stored and calculated in **integer cents** (`amountCents: number`) inside `packages/core` and SQLite to eliminate floating-point drift.
- Formatting uses Brazilian Real (`pt-BR`) grouping: `R$ 1.555.555,10` (never scientific notation or lossy compact abbreviations like `1.6M` in financial tables/KPIs).

### 3.3 Wire-Compatible Encrypted Drive Sync (`schemaVersion: 3`)
- Encryption envelope (`version: 1`):
  - **KDF:** `argon2id` (`memory: 19456`, `iterations: 2`, `parallelism: 1`, `hashLength: 32`, 16-byte random salt)
  - **Cipher:** `aes-256-gcm` (12-byte random nonce, 16-byte auth tag `mac`)
  - **Max snapshot size:** 50 MB
- Merge semantics:
  - Per-entity **Vector Clocks** + **Tombstones** + **Reset ID** (`sync.reset_id`) so factory resets propagate cleanly across devices.
  - Concurrent conflicting edits are logged in `sync_conflicts` rather than silently corrupting data.
  - Because the envelope and JSON snapshot match the existing Flutter implementation, a user can sync seamlessly across Electron Classic, Electron Modern, React Native Classic, React Native Modern, and existing Flutter devices.
