import type {
  FinanceAccount,
  FinanceBudget,
  FinanceRecurrence,
  FinanceTransaction,
} from '../domain/types';

/** Tombstone record preventing deleted entities from resurrecting during sync. */
export interface TombstoneRecord {
  entityType: 'account' | 'transaction' | 'budget' | 'recurrence';
  entityId: string;
  deletedAt: number;
  originDeviceId: string;
  vectorClock: Record<string, number>;
}

/** Stored preference record (optionally replicated via Drive sync). */
export interface PreferenceRecord {
  key: string;
  valueJson: string;
  synchronizable: boolean;
  updatedAt: number;
  originDeviceId: string;
  vectorClock: Record<string, number>;
}

/** Concurrent sync conflict log entry. */
export interface SyncConflictRecord {
  id: string;
  entityType: string;
  entityId: string;
  localJson: string;
  remoteJson: string;
  createdAt: number;
}

/** Local audit log entry for AI tool invocations. */
export interface AIToolAuditRecord {
  id: string;
  toolName: string;
  risk: 'read' | 'draft';
  argumentsSummary: string;
  success: boolean;
  createdAt: number;
}

/**
 * Persistence port implemented by Electron (`better-sqlite3`), React Native
 * (`op-sqlite` / `expo-sqlite`), and in-memory test doubles.
 */
export interface DatabaseAdapter {
  listAccounts(includeDeleted?: boolean): Promise<FinanceAccount[]>;
  upsertAccount(account: FinanceAccount): Promise<void>;
  deleteAccount(id: string, tombstone: TombstoneRecord): Promise<void>;

  listTransactions(includeDeleted?: boolean): Promise<FinanceTransaction[]>;
  upsertTransactions(txs: FinanceTransaction[]): Promise<void>;
  deleteTransactions(ids: string[], tombstones: TombstoneRecord[]): Promise<void>;

  listBudgets(includeDeleted?: boolean): Promise<FinanceBudget[]>;
  upsertBudget(budget: FinanceBudget): Promise<void>;
  deleteBudget(id: string, tombstone: TombstoneRecord): Promise<void>;

  listRecurrences(includeDeleted?: boolean): Promise<FinanceRecurrence[]>;
  upsertRecurrence(rule: FinanceRecurrence): Promise<void>;
  deleteRecurrence(id: string, tombstone: TombstoneRecord): Promise<void>;

  listPreferences(onlySynchronizable?: boolean): Promise<PreferenceRecord[]>;
  getPreference(key: string): Promise<PreferenceRecord | null>;
  upsertPreference(record: PreferenceRecord): Promise<void>;

  listTombstones(): Promise<TombstoneRecord[]>;
  upsertTombstone(record: TombstoneRecord): Promise<void>;
  recordConflict(conflict: SyncConflictRecord): Promise<void>;

  getSyncMeta(key: string): Promise<string | null>;
  setSyncMeta(key: string, value: string): Promise<void>;
  recordAIToolAudit(entry: AIToolAuditRecord): Promise<void>;

  /** Wipes all local domain data for factory reset or remote reset propagation. */
  wipeAllData(): Promise<void>;
}

/** Secure key-value storage port (OS Keychain / Electron safeStorage / RN Keychain). */
export interface SecretStoreAdapter {
  getSecret(key: string): Promise<string | null>;
  setSecret(key: string, value: string): Promise<void>;
  deleteSecret(key: string): Promise<void>;
}

/** Cryptographic primitives port for wire-compatible E2EE Drive Sync (Envelope v1). */
export interface CryptoAdapter {
  randomBytes(length: number): Uint8Array;
  deriveArgon2id(params: {
    password: string;
    salt: Uint8Array;
    memory: number;
    iterations: number;
    parallelism: number;
    hashLength: number;
  }): Promise<Uint8Array>;
  encryptAes256Gcm(params: {
    key: Uint8Array;
    nonce: Uint8Array;
    plaintext: Uint8Array;
  }): Promise<{ ciphertext: Uint8Array; mac: Uint8Array }>;
  decryptAes256Gcm(params: {
    key: Uint8Array;
    nonce: Uint8Array;
    ciphertext: Uint8Array;
    mac: Uint8Array;
  }): Promise<Uint8Array>;
}

/** Authenticated Google Drive OAuth session returned by platform adapters. */
export interface DriveAuthSession {
  accessToken: string;
  accountEmail: string | null;
}

/** Google Drive OAuth port implemented by Electron loopback & React Native Google Sign-In. */
export interface DriveAuthAdapter {
  /** Whether OAuth credentials are configured for the current platform. */
  isConfigured?(): Promise<boolean> | boolean;
  /** Runs interactive Google OAuth consent flow for `drive.appdata` scope. */
  connect(): Promise<DriveAuthSession>;
  /** Restores a valid or refreshable session silently without UI prompts. */
  restore(): Promise<DriveAuthSession | null>;
  /** Clears cached access token (e.g. after HTTP 401) to force fresh refresh. */
  invalidateCachedSession(): Promise<void>;
  /** Signs out and revokes/deletes local OAuth tokens. */
  disconnect(): Promise<void>;
}

/** Platform voice recorder port (Desktop MediaRecorder / RN native audio). */
export interface VoiceRecorderAdapter {
  isAvailable(): Promise<boolean>;
  startRecording(): Promise<void>;
  stopRecording(): Promise<{ audioBytes: Uint8Array; mimeType: string }>;
  cancelRecording(): Promise<void>;
}

/** Clipboard / file export port for CSV exports. */
export interface FileExportAdapter {
  copyText(content: string): Promise<void>;
  saveCsv?(filename: string, content: string): Promise<void>;
}
