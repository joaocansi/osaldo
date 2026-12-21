import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import {
  toMonthKey,
  type SaldoSnapshot,
  type SaldoStore,
} from '@saldo/core';
import { useState } from 'react';

interface SaldoContextValue {
  store: SaldoStore;
  month: string;
  setMonth: (monthKey: string) => void;
}

const SaldoContext = createContext<SaldoContextValue | null>(null);

export interface SaldoProviderProps {
  store: SaldoStore;
  initialMonth?: string;
  children: ReactNode;
}

/**
 * Root React provider connecting both Electron and React Native shells
 * to the single `@saldo/core` reactive store and active calendar month.
 */
export function SaldoProvider({ store, initialMonth, children }: SaldoProviderProps) {
  const [month, setMonth] = useState<string>(() => initialMonth ?? toMonthKey(new Date()));

  useEffect(() => {
    void store.hydrate().then(() => store.sync?.initialize());
  }, [store]);

  return (
    <SaldoContext.Provider value={{ store, month, setMonth }}>
      {children}
    </SaldoContext.Provider>
  );
}

/** Returns the live reactive `@saldo/core` snapshot, store handle, and active month. */
export function useSaldo(): {
  snapshot: SaldoSnapshot;
  store: SaldoStore;
  month: string;
  setMonth: (monthKey: string) => void;
  refresh: () => Promise<void>;
} {
  const ctx = useContext(SaldoContext);
  if (!ctx) {
    throw new Error('useSaldo must be used inside <SaldoProvider>.');
  }
  const snapshot = useSyncExternalStore(ctx.store.subscribe, ctx.store.getSnapshot);
  const refresh = useCallback(async () => {
    await ctx.store.hydrate();
    ctx.store.sync?.markLocalChange();
  }, [ctx.store]);
  return {
    snapshot,
    store: ctx.store,
    month: ctx.month,
    setMonth: ctx.setMonth,
    refresh,
  };
}
