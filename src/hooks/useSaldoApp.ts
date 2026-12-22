import { useCallback, useEffect, useState } from 'react';
import { saldoApi } from '../api/bridge';
import type {
  AppHydrationDto,
  CreateAccountInput,
  CreateTransactionInput,
  DashboardViewDto,
  EditScope,
  FinanceTransaction,
  PayCardInvoiceInput,
  UpdateTransactionPatch,
} from '../api/types';
import { currentMonthKey } from '../api/types';

/**
 * Primary application state hook bridging React views to Rust core commands (`src-tauri`).
 * Keeps UI components purely declarative while every calculation runs in Rust.
 */
export function useSaldoApp() {
  const [monthKey, setMonthKey] = useState<string>(currentMonthKey());
  const [selectedAccountId, setSelectedAccountId] = useState<string | null>(null);
  const [hydration, setHydration] = useState<AppHydrationDto | null>(null);
  const [dashboard, setDashboard] = useState<DashboardViewDto | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [busy, setBusy] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(
    async (targetMonth = monthKey, targetAccount = selectedAccountId) => {
      try {
        const [hyd, dash] = await Promise.all([
          saldoApi.hydrateApp(),
          saldoApi.getDashboardView(targetMonth, targetAccount),
        ]);
        setHydration(hyd);
        setDashboard(dash);
        setError(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : String(err));
      } finally {
        setLoading(false);
      }
    },
    [monthKey, selectedAccountId],
  );

  useEffect(() => {
    void refresh(monthKey, selectedAccountId);
  }, [monthKey, selectedAccountId, refresh]);

  const runMutation = useCallback(
    async (work: () => Promise<unknown>) => {
      setBusy(true);
      setError(null);
      try {
        await work();
        await refresh();
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        setError(msg);
        throw new Error(msg);
      } finally {
        setBusy(false);
      }
    },
    [refresh],
  );

  return {
    monthKey,
    setMonthKey,
    selectedAccountId,
    setSelectedAccountId,
    hydration,
    dashboard,
    loading,
    busy,
    error,
    clearError: () => setError(null),
    refresh,

    toggleTheme: () =>
      runMutation(async () => {
        const next = hydration?.appearance.themeMode === 'dark' ? 'light' : 'dark';
        await saldoApi.updateTheme(next);
      }),
    saveDisplayName: (name: string) => runMutation(() => saldoApi.saveDisplayName(name)),
    updateAiSettings: (endpoint: string, model: string, apiKey?: string) =>
      runMutation(() => saldoApi.updateAiSettings(endpoint, model, apiKey)),
    factoryReset: () =>
      runMutation(async () => {
        await saldoApi.factoryReset();
        setSelectedAccountId(null);
      }),
    seedDemoData: () => runMutation(() => saldoApi.seedDemoData()),

    saveAccount: (input: CreateAccountInput) => runMutation(() => saldoApi.saveAccount(input)),
    deleteAccount: (accountId: string) =>
      runMutation(async () => {
        await saldoApi.deleteAccount(accountId, monthKey);
        if (selectedAccountId === accountId) setSelectedAccountId(null);
      }),

    createTransaction: (input: CreateTransactionInput) =>
      runMutation(() => saldoApi.createTransaction(input)),
    updateTransaction: (target: FinanceTransaction, patch: UpdateTransactionPatch, scope: EditScope) =>
      runMutation(() => saldoApi.updateTransaction(target, patch, scope)),
    deleteTransaction: (target: FinanceTransaction, scope: EditScope) =>
      runMutation(() => saldoApi.deleteTransaction(target, scope)),
    toggleTransactionPaid: (target: FinanceTransaction) =>
      runMutation(() => saldoApi.toggleTransactionPaid(target)),
    payCardInvoice: (input: PayCardInvoiceInput) =>
      runMutation(() => saldoApi.payCardInvoice(input)),

    saveBudget: (category: string, limitCents: number, id?: string) =>
      runMutation(() => saldoApi.saveBudget(category, limitCents, id)),
    deleteBudget: (budgetId: string) => runMutation(() => saldoApi.deleteBudget(budgetId)),

    connectGoogleDrive: (passphrase: string) =>
      runMutation(() => saldoApi.connectGoogleDrive(passphrase)),
    syncNow: () => runMutation(() => saldoApi.syncNow()),
    disconnectGoogleDrive: () => runMutation(() => saldoApi.disconnectGoogleDrive()),
  };
}
