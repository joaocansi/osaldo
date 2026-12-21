import {
  InMemoryDatabaseAdapter,
  type FinanceAccount,
  type FinanceBudget,
  type FinanceRecurrence,
  type FinanceTransaction,
  type PreferenceRecord,
  type TombstoneRecord,
} from '@saldo/core';

const STORAGE_KEY = 'saldo.desktop.db.v1';

interface SerializedDb {
  accounts: FinanceAccount[];
  transactions: FinanceTransaction[];
  budgets: FinanceBudget[];
  recurrences: FinanceRecurrence[];
  preferences: PreferenceRecord[];
  tombstones: TombstoneRecord[];
}

/**
 * Local persistent DatabaseAdapter for Electron renderer / browser dev previews.
 * Implements the exact `@saldo/core` DatabaseAdapter port so swapping in
 * `better-sqlite3` over IPC requires zero UI or hook changes.
 */
export class PersistentDesktopDatabaseAdapter extends InMemoryDatabaseAdapter {
  constructor() {
    super();
    void this.restoreFromStorage();
  }

  private async restoreFromStorage(): Promise<void> {
    if (typeof window === 'undefined') return;
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    try {
      const parsed = JSON.parse(raw) as Partial<SerializedDb>;
      for (const a of parsed.accounts ?? []) await super.upsertAccount(a);
      if (parsed.transactions?.length) await super.upsertTransactions(parsed.transactions);
      for (const b of parsed.budgets ?? []) await super.upsertBudget(b);
      for (const r of parsed.recurrences ?? []) await super.upsertRecurrence(r);
      for (const p of parsed.preferences ?? []) await super.upsertPreference(p);
      for (const t of parsed.tombstones ?? []) await super.upsertTombstone(t);
    } catch {
      // Ignore corrupt local snapshot and start cleanly.
    }
  }

  private async flush(): Promise<void> {
    if (typeof window === 'undefined') return;
    const payload: SerializedDb = {
      accounts: await this.listAccounts(true),
      transactions: await this.listTransactions(true),
      budgets: await this.listBudgets(true),
      recurrences: await this.listRecurrences(true),
      preferences: await this.listPreferences(false),
      tombstones: await this.listTombstones(),
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  }

  override async upsertAccount(account: FinanceAccount): Promise<void> {
    await super.upsertAccount(account);
    await this.flush();
  }
  override async deleteAccount(id: string, tombstone: TombstoneRecord): Promise<void> {
    await super.deleteAccount(id, tombstone);
    await this.flush();
  }
  override async upsertTransactions(txs: FinanceTransaction[]): Promise<void> {
    await super.upsertTransactions(txs);
    await this.flush();
  }
  override async deleteTransactions(ids: string[], tombstones: TombstoneRecord[]): Promise<void> {
    await super.deleteTransactions(ids, tombstones);
    await this.flush();
  }
  override async upsertBudget(budget: FinanceBudget): Promise<void> {
    await super.upsertBudget(budget);
    await this.flush();
  }
  override async deleteBudget(id: string, tombstone: TombstoneRecord): Promise<void> {
    await super.deleteBudget(id, tombstone);
    await this.flush();
  }
  override async upsertRecurrence(rule: FinanceRecurrence): Promise<void> {
    await super.upsertRecurrence(rule);
    await this.flush();
  }
  override async deleteRecurrence(id: string, tombstone: TombstoneRecord): Promise<void> {
    await super.deleteRecurrence(id, tombstone);
    await this.flush();
  }
  override async upsertPreference(record: PreferenceRecord): Promise<void> {
    await super.upsertPreference(record);
    await this.flush();
  }
  override async wipeAllData(): Promise<void> {
    await super.wipeAllData();
    await this.flush();
  }
}
