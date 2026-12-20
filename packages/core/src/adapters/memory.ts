import type {
  FinanceAccount,
  FinanceBudget,
  FinanceRecurrence,
  FinanceTransaction,
} from '../domain/types';
import type {
  AIToolAuditRecord,
  DatabaseAdapter,
  PreferenceRecord,
  SecretStoreAdapter,
  SyncConflictRecord,
  TombstoneRecord,
} from '../ports/adapters';

/**
 * Pure in-memory implementation of [DatabaseAdapter] for unit testing and
 * zero-dependency sandbox previews.
 */
export class InMemoryDatabaseAdapter implements DatabaseAdapter {
  private accounts = new Map<string, FinanceAccount>();
  private transactions = new Map<string, FinanceTransaction>();
  private budgets = new Map<string, FinanceBudget>();
  private recurrences = new Map<string, FinanceRecurrence>();
  private preferences = new Map<string, PreferenceRecord>();
  private tombstones = new Map<string, TombstoneRecord>();
  private conflicts: SyncConflictRecord[] = [];
  private syncMeta = new Map<string, string>();
  private aiAudit: AIToolAuditRecord[] = [];

  async listAccounts(includeDeleted = false): Promise<FinanceAccount[]> {
    return [...this.accounts.values()].filter((a) => includeDeleted || !a.deletedAt);
  }
  async upsertAccount(account: FinanceAccount): Promise<void> {
    this.accounts.set(account.id, account);
  }
  async deleteAccount(id: string, tombstone: TombstoneRecord): Promise<void> {
    this.accounts.delete(id);
    this.tombstones.set(`${tombstone.entityType}:${id}`, tombstone);
  }

  async listTransactions(includeDeleted = false): Promise<FinanceTransaction[]> {
    return [...this.transactions.values()].filter((t) => includeDeleted || !t.deletedAt);
  }
  async upsertTransactions(txs: FinanceTransaction[]): Promise<void> {
    for (const tx of txs) this.transactions.set(tx.id, tx);
  }
  async deleteTransactions(ids: string[], tombstones: TombstoneRecord[]): Promise<void> {
    for (const id of ids) this.transactions.delete(id);
    for (const t of tombstones) this.tombstones.set(`${t.entityType}:${t.entityId}`, t);
  }

  async listBudgets(includeDeleted = false): Promise<FinanceBudget[]> {
    return [...this.budgets.values()].filter((b) => includeDeleted || !b.deletedAt);
  }
  async upsertBudget(budget: FinanceBudget): Promise<void> {
    this.budgets.set(budget.id, budget);
  }
  async deleteBudget(id: string, tombstone: TombstoneRecord): Promise<void> {
    this.budgets.delete(id);
    this.tombstones.set(`${tombstone.entityType}:${id}`, tombstone);
  }

  async listRecurrences(includeDeleted = false): Promise<FinanceRecurrence[]> {
    return [...this.recurrences.values()].filter((r) => includeDeleted || !r.deletedAt);
  }
  async upsertRecurrence(rule: FinanceRecurrence): Promise<void> {
    this.recurrences.set(rule.id, rule);
  }
  async deleteRecurrence(id: string, tombstone: TombstoneRecord): Promise<void> {
    this.recurrences.delete(id);
    this.tombstones.set(`${tombstone.entityType}:${id}`, tombstone);
  }

  async listPreferences(onlySynchronizable = false): Promise<PreferenceRecord[]> {
    return [...this.preferences.values()].filter((p) => !onlySynchronizable || p.synchronizable);
  }
  async getPreference(key: string): Promise<PreferenceRecord | null> {
    return this.preferences.get(key) ?? null;
  }
  async upsertPreference(record: PreferenceRecord): Promise<void> {
    this.preferences.set(record.key, record);
  }

  async listTombstones(): Promise<TombstoneRecord[]> {
    return [...this.tombstones.values()];
  }
  async upsertTombstone(record: TombstoneRecord): Promise<void> {
    this.tombstones.set(`${record.entityType}:${record.entityId}`, record);
  }
  async recordConflict(conflict: SyncConflictRecord): Promise<void> {
    this.conflicts.push(conflict);
  }
  async getSyncMeta(key: string): Promise<string | null> {
    return this.syncMeta.get(key) ?? null;
  }
  async setSyncMeta(key: string, value: string): Promise<void> {
    this.syncMeta.set(key, value);
  }
  async recordAIToolAudit(entry: AIToolAuditRecord): Promise<void> {
    this.aiAudit.push(entry);
  }
  async wipeAllData(): Promise<void> {
    this.accounts.clear();
    this.transactions.clear();
    this.budgets.clear();
    this.recurrences.clear();
    this.preferences.clear();
    this.tombstones.clear();
    this.conflicts = [];
  }
}

/** Pure in-memory implementation of [SecretStoreAdapter] for tests. */
export class InMemorySecretStore implements SecretStoreAdapter {
  private map = new Map<string, string>();
  async getSecret(key: string): Promise<string | null> {
    return this.map.get(key) ?? null;
  }
  async setSecret(key: string, value: string): Promise<void> {
    this.map.set(key, value);
  }
  async deleteSecret(key: string): Promise<void> {
    this.map.delete(key);
  }
}
