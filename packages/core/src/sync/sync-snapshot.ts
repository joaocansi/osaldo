import type {
  FinanceAccount,
  FinanceBudget,
  FinanceRecurrence,
  FinanceTransaction,
} from '../domain/types';
import type {
  DatabaseAdapter,
  PreferenceRecord,
  TombstoneRecord,
} from '../ports/adapters';
import { compareClocks } from './vector-clock';

export const SYNC_RESET_MARKER_KEY = 'sync.reset_id';

export interface SyncSnapshotV3 {
  schemaVersion: 3;
  resetId?: string;
  exportedAt: string;
  accounts: FinanceAccount[];
  transactions: FinanceTransaction[];
  budgets: FinanceBudget[];
  recurrences: FinanceRecurrence[];
  preferences: PreferenceRecord[];
  tombstones: TombstoneRecord[];
}

export interface SyncMergeResult {
  changed: boolean;
  conflicts: number;
}

/**
 * Exports and merges UI-agnostic `schemaVersion: 3` snapshots using vector clocks,
 * tombstones, and remote reset propagation (`resetId`).
 */
export class SyncSnapshotStore {
  constructor(private readonly db: DatabaseAdapter) {}

  async exportSnapshot(): Promise<SyncSnapshotV3> {
    const [resetId, accounts, transactions, budgets, recurrences, preferences, tombstones] =
      await Promise.all([
        this.db.getSyncMeta(SYNC_RESET_MARKER_KEY),
        this.db.listAccounts(true),
        this.db.listTransactions(true),
        this.db.listBudgets(true),
        this.db.listRecurrences(true),
        this.db.listPreferences(true),
        this.db.listTombstones(),
      ]);

    return {
      schemaVersion: 3,
      ...(resetId ? { resetId } : {}),
      exportedAt: new Date().toISOString(),
      accounts,
      transactions,
      budgets,
      recurrences,
      preferences,
      tombstones,
    };
  }

  /** Builds an empty snapshot carrying `resetId` to propagate factory reset to other devices. */
  emptyResetSnapshot(resetId: string): SyncSnapshotV3 {
    return {
      schemaVersion: 3,
      resetId,
      exportedAt: new Date().toISOString(),
      accounts: [],
      transactions: [],
      budgets: [],
      recurrences: [],
      preferences: [],
      tombstones: [],
    };
  }

  async merge(remote: SyncSnapshotV3): Promise<SyncMergeResult> {
    if (remote.schemaVersion !== 3) {
      throw new Error('Versão do snapshot não suportada.');
    }

    let changed = false;
    let conflicts = 0;

    const localResetId = await this.db.getSyncMeta(SYNC_RESET_MARKER_KEY);
    if (!remote.resetId && localResetId) {
      return { changed: false, conflicts: 0 };
    }
    if (remote.resetId && remote.resetId !== localResetId) {
      await this.db.wipeAllData();
      await this.db.setSyncMeta(SYNC_RESET_MARKER_KEY, remote.resetId);
      changed = true;
    }

    const tombstoneSet = new Set<string>();
    for (const t of remote.tombstones) {
      await this.db.upsertTombstone(t);
      tombstoneSet.add(`${t.entityType}:${t.entityId}`);
    }

    const localAccounts = new Map((await this.db.listAccounts(true)).map((a) => [a.id, a]));
    for (const acc of remote.accounts) {
      if (tombstoneSet.has(`account:${acc.id}`)) continue;
      const local = localAccounts.get(acc.id);
      const outcome = this.decideWinner(local, acc);
      if (outcome === 'remote') {
        await this.db.upsertAccount(acc);
        changed = true;
      } else if (outcome === 'conflict' && local) {
        conflicts++;
        await this.db.recordConflict({
          id: `conf_${Date.now()}_${acc.id}`,
          entityType: 'account',
          entityId: acc.id,
          localJson: JSON.stringify(local),
          remoteJson: JSON.stringify(acc),
          createdAt: Date.now(),
        });
      }
    }

    const localTxs = new Map((await this.db.listTransactions(true)).map((t) => [t.id, t]));
    const toUpsertTxs: FinanceTransaction[] = [];
    for (const tx of remote.transactions) {
      if (tombstoneSet.has(`transaction:${tx.id}`)) continue;
      const local = localTxs.get(tx.id);
      const outcome = this.decideWinner(local, tx);
      if (outcome === 'remote') {
        toUpsertTxs.push(tx);
        changed = true;
      } else if (outcome === 'conflict' && local) {
        conflicts++;
        await this.db.recordConflict({
          id: `conf_${Date.now()}_${tx.id}`,
          entityType: 'transaction',
          entityId: tx.id,
          localJson: JSON.stringify(local),
          remoteJson: JSON.stringify(tx),
          createdAt: Date.now(),
        });
      }
    }
    if (toUpsertTxs.length > 0) await this.db.upsertTransactions(toUpsertTxs);

    const localBudgets = new Map((await this.db.listBudgets(true)).map((b) => [b.id, b]));
    for (const b of remote.budgets) {
      if (tombstoneSet.has(`budget:${b.id}`)) continue;
      if (this.decideWinner(localBudgets.get(b.id), b) === 'remote') {
        await this.db.upsertBudget(b);
        changed = true;
      }
    }

    const localRecurrences = new Map((await this.db.listRecurrences(true)).map((r) => [r.id, r]));
    for (const rec of remote.recurrences ?? []) {
      if (tombstoneSet.has(`recurrence:${rec.id}`)) continue;
      if (this.decideWinner(localRecurrences.get(rec.id), rec) === 'remote') {
        await this.db.upsertRecurrence(rec);
        changed = true;
      }
    }

    for (const pref of remote.preferences) {
      const local = await this.db.getPreference(pref.key);
      if (!local || compareClocks(pref.vectorClock, local.vectorClock) === 'after') {
        await this.db.upsertPreference(pref);
        changed = true;
      }
    }

    return { changed, conflicts };
  }

  private decideWinner<T extends { vectorClock?: Record<string, number>; updatedAt?: number }>(
    local: T | undefined,
    remote: T,
  ): 'local' | 'remote' | 'conflict' {
    if (!local) return 'remote';
    const rel = compareClocks(remote.vectorClock ?? {}, local.vectorClock ?? {});
    if (rel === 'after') return 'remote';
    if (rel === 'before' || rel === 'equal') return 'local';
    return (remote.updatedAt ?? 0) > (local.updatedAt ?? 0) ? 'remote' : 'conflict';
  }
}
