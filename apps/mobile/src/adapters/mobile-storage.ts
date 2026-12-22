import { Platform } from 'react-native';
import {
  InMemoryDatabaseAdapter,
  type FinanceAccount,
  type FinanceBudget,
  type FinanceRecurrence,
  type FinanceTransaction,
  type PreferenceRecord,
  type TombstoneRecord,
} from '@saldo/core';

const STORAGE_KEY = 'saldo.mobile.db.v1';

interface SerializedMobileDb {
  accounts: FinanceAccount[];
  transactions: FinanceTransaction[];
  budgets: FinanceBudget[];
  recurrences: FinanceRecurrence[];
  preferences: PreferenceRecord[];
  tombstones: TombstoneRecord[];
}

interface NativeSqliteDb {
  execSync(sql: string): void;
  getFirstSync<T>(sql: string, params?: unknown[]): T | null;
  runSync(sql: string, params?: unknown[]): unknown;
}

function openNativeSqlite(): NativeSqliteDb | null {
  if (Platform.OS === 'web') return null;
  try {
    // Dynamic require prevents web bundler from executing native SQLite init on web.
    const SQLite = require('expo-sqlite') as {
      openDatabaseSync: (name: string) => NativeSqliteDb;
    };
    const db = SQLite.openDatabaseSync('saldo.db');
    db.execSync(
      'CREATE TABLE IF NOT EXISTS saldo_state (key TEXT PRIMARY KEY NOT NULL, payload TEXT NOT NULL);',
    );
    return db;
  } catch {
    return null;
  }
}

function getWebStorage(): Storage | null {
  if (Platform.OS !== 'web') return null;
  try {
    if (typeof globalThis !== 'undefined' && 'localStorage' in globalThis) {
      return (globalThis as unknown as { localStorage: Storage }).localStorage;
    }
  } catch {
    // Blocked web storage.
  }
  return null;
}

/**
 * Local-first persistent DatabaseAdapter for `@saldo/mobile`:
 * - On Android/iOS: persists durably to native SQLite (`expo-sqlite`) synchronously on boot.
 * - On Web previews: persists to `localStorage`.
 */
export class PersistentMobileDatabaseAdapter extends InMemoryDatabaseAdapter {
  private readonly sqlite: NativeSqliteDb | null;
  private readonly ready: Promise<void>;

  constructor() {
    super();
    this.sqlite = openNativeSqlite();
    this.ready = this.restoreFromPersistence();
  }

  private readRaw(): string | null {
    if (this.sqlite) {
      try {
        const row = this.sqlite.getFirstSync<{ payload: string }>(
          'SELECT payload FROM saldo_state WHERE key = ?',
          [STORAGE_KEY],
        );
        return row?.payload ?? null;
      } catch {
        return null;
      }
    }
    const web = getWebStorage();
    return web ? web.getItem(STORAGE_KEY) : null;
  }

  private writeRaw(serialized: string): void {
    if (this.sqlite) {
      try {
        this.sqlite.runSync(
          'INSERT OR REPLACE INTO saldo_state (key, payload) VALUES (?, ?)',
          [STORAGE_KEY, serialized],
        );
      } catch {
        // Ignore transient SQLite write error.
      }
      return;
    }
    const web = getWebStorage();
    if (web) web.setItem(STORAGE_KEY, serialized);
  }

  private async restoreFromPersistence(): Promise<void> {
    const raw = this.readRaw();
    if (!raw) return;
    try {
      const parsed = JSON.parse(raw) as Partial<SerializedMobileDb>;
      for (const a of parsed.accounts ?? []) await super.upsertAccount(a);
      if (parsed.transactions?.length) await super.upsertTransactions(parsed.transactions);
      for (const b of parsed.budgets ?? []) await super.upsertBudget(b);
      for (const r of parsed.recurrences ?? []) await super.upsertRecurrence(r);
      for (const p of parsed.preferences ?? []) await super.upsertPreference(p);
      for (const t of parsed.tombstones ?? []) await super.upsertTombstone(t);
    } catch {
      // Ignore corrupt snapshot and start cleanly.
    }
  }

  private async flush(): Promise<void> {
    const payload: SerializedMobileDb = {
      accounts: await super.listAccounts(true),
      transactions: await super.listTransactions(true),
      budgets: await super.listBudgets(true),
      recurrences: await super.listRecurrences(true),
      preferences: await super.listPreferences(false),
      tombstones: await super.listTombstones(),
    };
    this.writeRaw(JSON.stringify(payload));
  }

  override async listAccounts(includeDeleted?: boolean): Promise<FinanceAccount[]> {
    await this.ready;
    return super.listAccounts(includeDeleted);
  }
  override async listTransactions(includeDeleted?: boolean): Promise<FinanceTransaction[]> {
    await this.ready;
    return super.listTransactions(includeDeleted);
  }
  override async listBudgets(includeDeleted?: boolean): Promise<FinanceBudget[]> {
    await this.ready;
    return super.listBudgets(includeDeleted);
  }
  override async listRecurrences(includeDeleted?: boolean): Promise<FinanceRecurrence[]> {
    await this.ready;
    return super.listRecurrences(includeDeleted);
  }
  override async listPreferences(syncableOnly?: boolean): Promise<PreferenceRecord[]> {
    await this.ready;
    return super.listPreferences(syncableOnly);
  }
  override async listTombstones(): Promise<TombstoneRecord[]> {
    await this.ready;
    return super.listTombstones();
  }

  override async upsertAccount(account: FinanceAccount): Promise<void> {
    await this.ready;
    await super.upsertAccount(account);
    await this.flush();
  }
  override async deleteAccount(id: string, tombstone: TombstoneRecord): Promise<void> {
    await this.ready;
    await super.deleteAccount(id, tombstone);
    await this.flush();
  }
  override async upsertTransactions(txs: FinanceTransaction[]): Promise<void> {
    await this.ready;
    await super.upsertTransactions(txs);
    await this.flush();
  }
  override async deleteTransactions(ids: string[], tombstones: TombstoneRecord[]): Promise<void> {
    await this.ready;
    await super.deleteTransactions(ids, tombstones);
    await this.flush();
  }
  override async upsertBudget(budget: FinanceBudget): Promise<void> {
    await this.ready;
    await super.upsertBudget(budget);
    await this.flush();
  }
  override async deleteBudget(id: string, tombstone: TombstoneRecord): Promise<void> {
    await this.ready;
    await super.deleteBudget(id, tombstone);
    await this.flush();
  }
  override async upsertRecurrence(rule: FinanceRecurrence): Promise<void> {
    await this.ready;
    await super.upsertRecurrence(rule);
    await this.flush();
  }
  override async deleteRecurrence(id: string, tombstone: TombstoneRecord): Promise<void> {
    await this.ready;
    await super.deleteRecurrence(id, tombstone);
    await this.flush();
  }
  override async upsertPreference(record: PreferenceRecord): Promise<void> {
    await this.ready;
    await super.upsertPreference(record);
    await this.flush();
  }
  override async wipeAllData(): Promise<void> {
    await this.ready;
    await super.wipeAllData();
    await this.flush();
  }
}
