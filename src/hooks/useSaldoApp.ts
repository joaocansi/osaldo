import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { saldoApi } from '../api/bridge';
import type {
  AiProviderKind,
  AppHydrationDto,
  CreateAccountInput,
  CreateTransactionInput,
  DashboardViewDto,
  EditScope,
  FinanceTransaction,
  FixedViewMode,
  PayCardInvoiceInput,
  SyncPhase,
  SyncStatusDto,
  UpdateTransactionPatch,
} from '../api/types';
import { currentMonthKey } from '../api/types';

const AUTO_SYNC_DEBOUNCE_MS = 2000;
const RESUME_SYNC_COOLDOWN_MS = 60_000;
const STARTUP_SYNC_DELAY_MS = 1200;
const SILENT_SYNC_INDICATOR_DELAY_MS = 350;

function syncStatusChanged(prev: SyncStatusDto, next: SyncStatusDto): boolean {
  return (
    prev.connected !== next.connected ||
    prev.autoSync !== next.autoSync ||
    prev.accountEmail !== next.accountEmail ||
    prev.lastSyncedAt !== next.lastSyncedAt ||
    prev.statusLabel !== next.statusLabel ||
    prev.conflictCount !== next.conflictCount ||
    prev.error !== next.error
  );
}

/**
 * Primary application state hook bridging React views to async Rust core commands (`src-tauri`).
 *
 * Performance & stability architecture:
 * - Separates lightweight month/account switches (`get_dashboard_view` ONLY) from full
 *   state reloads (`hydrate_app` + `get_dashboard_view`).
 * - Keeps ALL action callbacks permanently stable (`[]` deps via refs) so child `React.memo`
 *   boundaries stay intact and global lifecycle listeners never tear down on month navigation.
 * - Skips full reloads and re-renders when a background Google Drive sync completes as a
 *   no-op (`dataChanged === false`), patching `hydration.sync` only when visible status changes.
 * - Applies UI-only preference updates (theme, fixedViewMode, autoSync) optimistically
 *   without re-running financial dashboard calculations.
 */
export function useSaldoApp() {
  const [monthKey, setMonthKey] = useState<string>(currentMonthKey());
  const [selectedAccountId, setSelectedAccountId] = useState<string | null>(null);
  const [hydration, setHydration] = useState<AppHydrationDto | null>(null);
  const [dashboard, setDashboard] = useState<DashboardViewDto | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [busy, setBusy] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [revision, setRevision] = useState<number>(0);
  const [syncPhase, setSyncPhase] = useState<SyncPhase>('idle');

  const monthKeyRef = useRef<string>(monthKey);
  const selectedAccountIdRef = useRef<string | null>(selectedAccountId);
  const themeModeRef = useRef<'light' | 'dark'>('light');
  const hydratedOnceRef = useRef<boolean>(false);
  const requestSeqRef = useRef<number>(0);
  const syncDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const syncInFlightRef = useRef<boolean>(false);
  const rerunSyncRef = useRef<boolean>(false);
  const startupSyncedRef = useRef<boolean>(false);
  const lastSyncCompletedAtRef = useRef<number>(0);
  const syncStateRef = useRef<{ connected: boolean; autoSync: boolean; phase: SyncPhase }>({
    connected: false,
    autoSync: true,
    phase: 'idle',
  });

  monthKeyRef.current = monthKey;
  selectedAccountIdRef.current = selectedAccountId;
  if (hydration?.appearance.themeMode) {
    themeModeRef.current = hydration.appearance.themeMode;
  }
  syncStateRef.current = {
    connected: Boolean(hydration?.sync.connected),
    autoSync: hydration?.sync.autoSync ?? true,
    phase: syncPhase,
  };

  /** Full state reload (initial boot, mutations, or remote sync changes). */
  const fetchFullState = useCallback(
    async (
      targetMonth = monthKeyRef.current,
      targetAccount = selectedAccountIdRef.current,
      bumpRevision = true,
    ) => {
      const seq = ++requestSeqRef.current;
      try {
        const [hyd, dash] = await Promise.all([
          saldoApi.hydrateApp(),
          saldoApi.getDashboardView(targetMonth, targetAccount),
        ]);
        if (seq !== requestSeqRef.current) return;
        hydratedOnceRef.current = true;
        setHydration(hyd);
        setDashboard(dash);
        if (bumpRevision) {
          setRevision((r) => r + 1);
        }
        setError(null);
      } catch (err) {
        if (seq !== requestSeqRef.current) return;
        setError(err instanceof Error ? err.message : String(err));
      } finally {
        if (seq === requestSeqRef.current) {
          setLoading(false);
        }
      }
    },
    [],
  );

  /** Fast dashboard-only reload when navigating months or filtering Plano de Contas. */
  const fetchDashboardOnly = useCallback(
    async (targetMonth = monthKeyRef.current, targetAccount = selectedAccountIdRef.current) => {
      const seq = ++requestSeqRef.current;
      try {
        const dash = await saldoApi.getDashboardView(targetMonth, targetAccount);
        if (seq !== requestSeqRef.current) return;
        setDashboard(dash);
        setError(null);
      } catch (err) {
        if (seq !== requestSeqRef.current) return;
        setError(err instanceof Error ? err.message : String(err));
      }
    },
    [],
  );

  const refresh = useCallback(
    (targetMonth = monthKeyRef.current, targetAccount = selectedAccountIdRef.current) =>
      fetchFullState(targetMonth, targetAccount, true),
    [fetchFullState],
  );

  useEffect(() => {
    if (!hydratedOnceRef.current) {
      void fetchFullState(monthKey, selectedAccountId, false);
    } else {
      void fetchDashboardOnly(monthKey, selectedAccountId);
    }
  }, [monthKey, selectedAccountId, fetchFullState, fetchDashboardOnly]);

  const clearSyncDebounce = useCallback(() => {
    if (syncDebounceRef.current) {
      clearTimeout(syncDebounceRef.current);
      syncDebounceRef.current = null;
    }
  }, []);

  const patchSyncStatus = useCallback((nextSync: SyncStatusDto) => {
    setHydration((prev) => {
      if (!prev || !syncStatusChanged(prev.sync, nextSync)) return prev;
      return { ...prev, sync: nextSync };
    });
  }, []);

  const executeSync = useCallback(
    async (options: { surfaceErrors?: boolean } = {}) => {
      if (!syncStateRef.current.connected) return;
      clearSyncDebounce();
      if (syncInFlightRef.current) {
        rerunSyncRef.current = true;
        return;
      }

      syncInFlightRef.current = true;
      const isInteractive = Boolean(options.surfaceErrors);
      let indicatorTimer: ReturnType<typeof setTimeout> | null = null;
      let showedSyncing = false;

      if (isInteractive) {
        showedSyncing = true;
        setSyncPhase('syncing');
      } else {
        // Defer showing 'syncing' on silent background checks so fast 1-call no-op
        // version checks finish with ZERO full-app re-renders.
        indicatorTimer = setTimeout(() => {
          indicatorTimer = null;
          showedSyncing = true;
          setSyncPhase('syncing');
        }, SILENT_SYNC_INDICATOR_DELAY_MS);
      }

      try {
        const status = await saldoApi.syncNow();
        if (indicatorTimer) {
          clearTimeout(indicatorTimer);
          indicatorTimer = null;
        }
        lastSyncCompletedAtRef.current = Date.now();

        if (showedSyncing || syncStateRef.current.phase !== 'idle') {
          setSyncPhase('idle');
        }

        if (status.dataChanged) {
          await fetchFullState(monthKeyRef.current, selectedAccountIdRef.current, true);
        } else {
          patchSyncStatus(status);
        }
      } catch (err) {
        if (indicatorTimer) {
          clearTimeout(indicatorTimer);
          indicatorTimer = null;
        }
        const msg = err instanceof Error ? err.message : String(err);
        setSyncPhase('error');
        try {
          const status = await saldoApi.getSyncStatus();
          patchSyncStatus(status);
        } catch {
          // Keep current status if status lookup fails.
        }
        if (options.surfaceErrors) {
          setError(msg);
          throw new Error(msg);
        }
      } finally {
        syncInFlightRef.current = false;
        if (rerunSyncRef.current && syncStateRef.current.connected) {
          rerunSyncRef.current = false;
          void executeSync({ surfaceErrors: false });
        }
      }
    },
    [clearSyncDebounce, fetchFullState, patchSyncStatus],
  );

  const scheduleAutoSync = useCallback(() => {
    const { connected, autoSync } = syncStateRef.current;
    if (!connected) return;
    setSyncPhase('pending');
    if (!autoSync) return;
    clearSyncDebounce();
    syncDebounceRef.current = setTimeout(() => {
      syncDebounceRef.current = null;
      void executeSync({ surfaceErrors: false });
    }, AUTO_SYNC_DEBOUNCE_MS);
  }, [clearSyncDebounce, executeSync]);

  // 1. Delayed automatic startup sync once hydration completes so boot & first click stay instant.
  const hasHydrated = Boolean(hydration);
  const syncConnected = Boolean(hydration?.sync.connected);
  const syncAutoEnabled = hydration?.sync.autoSync ?? true;
  useEffect(() => {
    if (!hasHydrated || startupSyncedRef.current) return;
    if (!syncConnected || !syncAutoEnabled) {
      startupSyncedRef.current = true;
      return;
    }
    const timer = setTimeout(() => {
      startupSyncedRef.current = true;
      void executeSync({ surfaceErrors: false });
    }, STARTUP_SYNC_DELAY_MS);
    return () => clearTimeout(timer);
  }, [hasHydrated, syncConnected, syncAutoEnabled, executeSync]);

  // 2. Pull remote updates when returning to the app & flush pending edits when going to background.
  // Registered ONCE for the entire session because `executeSync` and `clearSyncDebounce` are permanently stable.
  useEffect(() => {
    const triggerResumeSync = () => {
      if (!startupSyncedRef.current) return;
      const { connected, autoSync } = syncStateRef.current;
      if (!connected || !autoSync) return;
      const elapsed = Date.now() - lastSyncCompletedAtRef.current;
      if (elapsed < RESUME_SYNC_COOLDOWN_MS && syncStateRef.current.phase !== 'pending') {
        return;
      }
      void executeSync({ surfaceErrors: false });
    };

    const flushPendingOnBackground = () => {
      const { connected, phase } = syncStateRef.current;
      if (connected && phase === 'pending') {
        void executeSync({ surfaceErrors: false });
      }
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        triggerResumeSync();
      } else if (document.visibilityState === 'hidden') {
        flushPendingOnBackground();
      }
    };

    window.addEventListener('focus', triggerResumeSync);
    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('pagehide', flushPendingOnBackground);
    return () => {
      window.removeEventListener('focus', triggerResumeSync);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('pagehide', flushPendingOnBackground);
      clearSyncDebounce();
    };
  }, [executeSync, clearSyncDebounce]);

  const runMutation = useCallback(
    async (
      work: () => Promise<unknown>,
      opts: { triggersSync?: boolean; reload?: 'full' | 'dashboard' | 'none' } = {},
    ) => {
      const triggersSync = opts.triggersSync !== false;
      const reload = opts.reload ?? 'full';
      setBusy(true);
      setError(null);
      try {
        await work();
        if (reload === 'full') {
          await fetchFullState(monthKeyRef.current, selectedAccountIdRef.current, true);
        } else if (reload === 'dashboard') {
          await fetchDashboardOnly(monthKeyRef.current, selectedAccountIdRef.current);
          setRevision((r) => r + 1);
        }
        if (triggersSync) {
          scheduleAutoSync();
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        setError(msg);
        throw new Error(msg);
      } finally {
        setBusy(false);
      }
    },
    [fetchFullState, fetchDashboardOnly, scheduleAutoSync],
  );

  const clearError = useCallback(() => setError(null), []);

  const toggleTheme = useCallback(
    () =>
      runMutation(
        async () => {
          const next = themeModeRef.current === 'dark' ? 'light' : 'dark';
          themeModeRef.current = next;
          setHydration((prev) =>
            prev ? { ...prev, appearance: { ...prev.appearance, themeMode: next } } : prev,
          );
          await saldoApi.updateTheme(next);
        },
        { reload: 'none' },
      ),
    [runMutation],
  );

  const updateFixedViewMode = useCallback(
    (viewMode: FixedViewMode) =>
      runMutation(
        async () => {
          setHydration((prev) => (prev ? { ...prev, fixedViewMode: viewMode } : prev));
          await saldoApi.updateFixedViewMode(viewMode);
        },
        { reload: 'none' },
      ),
    [runMutation],
  );

  const saveDisplayName = useCallback(
    (name: string) =>
      runMutation(
        async () => {
          const trimmed = name.trim();
          await saldoApi.saveDisplayName(trimmed);
          setHydration((prev) => (prev ? { ...prev, displayName: trimmed } : prev));
        },
        { reload: 'none' },
      ),
    [runMutation],
  );

  const updateAiSettings = useCallback(
    (
      provider: AiProviderKind,
      endpoint: string,
      model: string,
      apiKey?: string,
      clearApiKey?: boolean,
    ) =>
      runMutation(
        async () => {
          await saldoApi.updateAiSettings(provider, endpoint, model, apiKey, clearApiKey);
          const hyd = await saldoApi.hydrateApp();
          setHydration(hyd);
        },
        { triggersSync: false, reload: 'none' },
      ),
    [runMutation],
  );

  const setVoiceEntryEnabled = useCallback(
    (enabled: boolean) =>
      runMutation(
        async () => {
          setHydration((prev) =>
            prev ? { ...prev, ai: { ...prev.ai, voiceEnabled: enabled } } : prev,
          );
          await saldoApi.setVoiceEntryEnabled(enabled);
        },
        { reload: 'none' },
      ),
    [runMutation],
  );

  const factoryReset = useCallback(
    () =>
      runMutation(
        async () => {
          clearSyncDebounce();
          await saldoApi.factoryReset();
          setSyncPhase('idle');
          setSelectedAccountId(null);
        },
        { triggersSync: false, reload: 'full' },
      ),
    [runMutation, clearSyncDebounce],
  );

  const saveAccount = useCallback(
    (input: CreateAccountInput) => runMutation(() => saldoApi.saveAccount(input), { reload: 'full' }),
    [runMutation],
  );

  const deleteAccount = useCallback(
    (accountId: string) =>
      runMutation(
        async () => {
          await saldoApi.deleteAccount(accountId, monthKeyRef.current);
          if (selectedAccountIdRef.current === accountId) {
            selectedAccountIdRef.current = null;
            setSelectedAccountId(null);
          }
        },
        { reload: 'full' },
      ),
    [runMutation],
  );

  const createTransaction = useCallback(
    (input: CreateTransactionInput) =>
      runMutation(() => saldoApi.createTransaction(input), { reload: 'dashboard' }),
    [runMutation],
  );

  const updateTransaction = useCallback(
    (target: FinanceTransaction, patch: UpdateTransactionPatch, scope: EditScope) =>
      runMutation(() => saldoApi.updateTransaction(target, patch, scope), { reload: 'dashboard' }),
    [runMutation],
  );

  const deleteTransaction = useCallback(
    (target: FinanceTransaction, scope: EditScope) =>
      runMutation(() => saldoApi.deleteTransaction(target, scope), { reload: 'dashboard' }),
    [runMutation],
  );

  const toggleTransactionPaid = useCallback(
    (target: FinanceTransaction) =>
      runMutation(() => saldoApi.toggleTransactionPaid(target), { reload: 'dashboard' }),
    [runMutation],
  );

  const payCardInvoice = useCallback(
    (input: PayCardInvoiceInput) =>
      runMutation(() => saldoApi.payCardInvoice(input), { reload: 'dashboard' }),
    [runMutation],
  );

  const saveBudget = useCallback(
    (category: string, limitCents: number, id?: string) =>
      runMutation(() => saldoApi.saveBudget(category, limitCents, id), { reload: 'dashboard' }),
    [runMutation],
  );

  const deleteBudget = useCallback(
    (budgetId: string) =>
      runMutation(() => saldoApi.deleteBudget(budgetId), { reload: 'dashboard' }),
    [runMutation],
  );

  const connectGoogleDrive = useCallback(
    (passphrase: string, allowAccountChange = false) =>
      runMutation(
        async () => {
          await saldoApi.connectGoogleDrive(passphrase, allowAccountChange);
          lastSyncCompletedAtRef.current = Date.now();
          setSyncPhase('idle');
        },
        { triggersSync: false, reload: 'full' },
      ),
    [runMutation],
  );

  const syncNow = useCallback(() => executeSync({ surfaceErrors: true }), [executeSync]);

  const resolveSyncConflict = useCallback(
    (conflictId: string, useRemote: boolean) =>
      runMutation(
        async () => {
          await saldoApi.resolveSyncConflict(conflictId, useRemote);
          lastSyncCompletedAtRef.current = Date.now();
          setSyncPhase('idle');
        },
        { triggersSync: false, reload: 'full' },
      ),
    [runMutation],
  );

  const setAutoSync = useCallback(
    (enabled: boolean) =>
      runMutation(
        async () => {
          const updated = await saldoApi.setAutoSync(enabled);
          patchSyncStatus(updated);
          if (enabled && syncStateRef.current.phase === 'pending') {
            void executeSync({ surfaceErrors: false });
          }
        },
        { triggersSync: false, reload: 'none' },
      ),
    [runMutation, patchSyncStatus, executeSync],
  );

  const disconnectGoogleDrive = useCallback(
    () =>
      runMutation(
        async () => {
          clearSyncDebounce();
          const updated = await saldoApi.disconnectGoogleDrive();
          patchSyncStatus(updated);
          setSyncPhase('idle');
        },
        { triggersSync: false, reload: 'none' },
      ),
    [runMutation, clearSyncDebounce, patchSyncStatus],
  );

  return useMemo(
    () => ({
      monthKey,
      setMonthKey,
      selectedAccountId,
      setSelectedAccountId,
      hydration,
      dashboard,
      loading,
      busy,
      error,
      revision,
      syncPhase,
      clearError,
      refresh,

      toggleTheme,
      updateFixedViewMode,
      saveDisplayName,
      updateAiSettings,
      setVoiceEntryEnabled,
      factoryReset,

      saveAccount,
      deleteAccount,

      createTransaction,
      updateTransaction,
      deleteTransaction,
      toggleTransactionPaid,
      payCardInvoice,

      saveBudget,
      deleteBudget,

      connectGoogleDrive,
      syncNow,
      resolveSyncConflict,
      setAutoSync,
      disconnectGoogleDrive,
    }),
    [
      monthKey,
      selectedAccountId,
      hydration,
      dashboard,
      loading,
      busy,
      error,
      revision,
      syncPhase,
      clearError,
      refresh,
      toggleTheme,
      updateFixedViewMode,
      saveDisplayName,
      updateAiSettings,
      setVoiceEntryEnabled,
      factoryReset,
      saveAccount,
      deleteAccount,
      createTransaction,
      updateTransaction,
      deleteTransaction,
      toggleTransactionPaid,
      payCardInvoice,
      saveBudget,
      deleteBudget,
      connectGoogleDrive,
      syncNow,
      resolveSyncConflict,
      setAutoSync,
      disconnectGoogleDrive,
    ],
  );
}
