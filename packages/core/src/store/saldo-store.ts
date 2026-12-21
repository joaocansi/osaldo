import {
  DEFAULT_AI_SETTINGS,
  DEFAULT_APPEARANCE_SETTINGS,
  type AISettings,
  type AppearanceSettings,
  type FinanceAccount,
  type FinanceBudget,
  type FinanceRecurrence,
  type FinanceTransaction,
} from '../domain/types';
import { FinanceService } from '../finance/finance-service';
import type { DatabaseAdapter } from '../ports/adapters';
import { tickClock } from '../sync/vector-clock';

export interface SaldoSnapshot {
  hydrated: boolean;
  displayName: string | null;
  accounts: FinanceAccount[];
  transactions: FinanceTransaction[];
  recurrences: FinanceRecurrence[];
  budgets: FinanceBudget[];
  appearance: AppearanceSettings;
  ai: AISettings;
}

type Listener = () => void;

/**
 * Reactive observable facade over `@saldo/core` designed for React's
 * `useSyncExternalStore` across both Electron and React Native shells.
 */
export class SaldoStore {
  readonly finance: FinanceService;
  private readonly listeners = new Set<Listener>();
  private state: SaldoSnapshot = {
    hydrated: false,
    displayName: null,
    accounts: [],
    transactions: [],
    recurrences: [],
    budgets: [],
    appearance: DEFAULT_APPEARANCE_SETTINGS,
    ai: DEFAULT_AI_SETTINGS,
  };

  constructor(
    private readonly db: DatabaseAdapter,
    private readonly deviceId: string,
  ) {
    this.finance = new FinanceService(db, deviceId);
  }

  getSnapshot = (): SaldoSnapshot => this.state;

  subscribe = (listener: Listener): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  async hydrate(): Promise<void> {
    const [accounts, transactions, recurrences, budgets, namePref, appPref, aiPref] = await Promise.all([
      this.db.listAccounts(),
      this.db.listTransactions(),
      this.db.listRecurrences(),
      this.db.listBudgets(),
      this.db.getPreference('profile.display_name'),
      this.db.getPreference('appearance.settings'),
      this.db.getPreference('ai.settings'),
    ]);

    this.state = {
      hydrated: true,
      displayName: namePref ? (JSON.parse(namePref.valueJson) as string) : null,
      accounts,
      transactions,
      recurrences,
      budgets,
      appearance: appPref
        ? { ...DEFAULT_APPEARANCE_SETTINGS, ...(JSON.parse(appPref.valueJson) as Partial<AppearanceSettings>) }
        : DEFAULT_APPEARANCE_SETTINGS,
      ai: aiPref
        ? { ...DEFAULT_AI_SETTINGS, ...(JSON.parse(aiPref.valueJson) as Partial<AISettings>) }
        : DEFAULT_AI_SETTINGS,
    };
    this.emit();
  }

  async saveDisplayName(name: string): Promise<void> {
    const trimmed = name.trim();
    if (!trimmed) throw new Error('Informe um nome válido.');
    await this.upsertPref('profile.display_name', trimmed, true);
    await this.hydrate();
  }

  async updateAppearance(patch: Partial<AppearanceSettings>): Promise<void> {
    const next = { ...this.state.appearance, ...patch };
    await this.upsertPref('appearance.settings', next, true);
    await this.hydrate();
  }

  async updateAISettings(patch: Partial<AISettings>): Promise<void> {
    const next = { ...this.state.ai, ...patch };
    await this.upsertPref('ai.settings', next, true);
    await this.hydrate();
  }

  async factoryReset(): Promise<void> {
    await this.db.wipeAllData();
    await this.db.setSyncMeta('sync.reset_id', `reset_${Date.now()}`);
    await this.hydrate();
  }

  private async upsertPref(key: string, value: unknown, synchronizable: boolean): Promise<void> {
    const existing = await this.db.getPreference(key);
    await this.db.upsertPreference({
      key,
      valueJson: JSON.stringify(value),
      synchronizable,
      updatedAt: Date.now(),
      originDeviceId: this.deviceId,
      vectorClock: tickClock(existing?.vectorClock ?? {}, this.deviceId),
    });
  }

  private emit(): void {
    for (const fn of this.listeners) fn();
  }
}
