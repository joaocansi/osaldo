import { useMemo, useState } from 'react';
import {
  computeRunningLedger,
  serializeTransactionsToCsv,
  toMonthKey,
  type CreateTransactionInput,
  type EditScope,
  type FinanceTransaction,
} from '@saldo/core';
import { useSaldo } from './context';
import { useCashAccounts } from './useAccountsAndCards';

export type LedgerStatusFilter = 'all' | 'pending' | 'paid';

/**
 * Hook driving both Classic `Razão` and Modern `Extrato`:
 * month filtering, account filtering, search, sorting, running balance, and CSV export.
 */
export function useLedgerRegister() {
  const { snapshot, store, month, refresh } = useSaldo();
  const { totals: cashTotals, overviews } = useCashAccounts();

  const [selectedAccountId, setSelectedAccountId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<LedgerStatusFilter>('all');
  const [query, setQuery] = useState('');
  const [sortAscending, setSortAscending] = useState(true);

  const accountById = useMemo(
    () => new Map(snapshot.accounts.map((a) => [a.id, a])),
    [snapshot.accounts],
  );

  const monthTransactions = useMemo(() => {
    const list = snapshot.transactions.filter((t) => {
      const key = toMonthKey(t.type === 'cardPayment' ? t.date : t.dueDate);
      return key === month;
    });
    return [...list].sort((a, b) =>
      sortAscending ? a.date.localeCompare(b.date) : b.date.localeCompare(a.date),
    );
  }, [snapshot.transactions, month, sortAscending]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return monthTransactions.filter((t) => {
      if (selectedAccountId && t.accountId !== selectedAccountId && t.targetAccountId !== selectedAccountId) {
        return false;
      }
      if (statusFilter === 'paid' && t.status !== 'paid') return false;
      if (statusFilter === 'pending' && t.status === 'paid') return false;
      if (q) {
        const accName = accountById.get(t.accountId)?.name.toLowerCase() ?? '';
        return (
          t.name.toLowerCase().includes(q) ||
          t.category.toLowerCase().includes(q) ||
          accName.includes(q)
        );
      }
      return true;
    });
  }, [monthTransactions, selectedAccountId, statusFilter, query, accountById]);

  const openingBaseCents = useMemo(() => {
    if (!selectedAccountId) {
      return cashTotals.balanceCents - cashTotals.netDeltaCents;
    }
    const found = overviews.find((o) => o.account.id === selectedAccountId);
    return found ? found.currentBalanceCents - found.monthNetDeltaCents : 0;
  }, [selectedAccountId, cashTotals, overviews]);

  const runningRows = useMemo(
    () =>
      computeRunningLedger({
        transactions: filtered,
        openingBaseCents,
        selectedAccountId,
      }),
    [filtered, openingBaseCents, selectedAccountId],
  );

  const createTransaction = async (input: CreateTransactionInput) => {
    const created = await store.finance.createTransactions(input);
    await refresh();
    return created;
  };

  const deleteTransaction = async (id: string, scope: EditScope = 'onlyThis') => {
    await store.finance.deleteTransaction(id, scope);
    await refresh();
  };

  const togglePaid = async (id: string) => {
    await store.finance.toggleTransactionPaid(id);
    await refresh();
  };

  const buildCsv = (rows: readonly FinanceTransaction[] = filtered) => {
    const nameMap = new Map(snapshot.accounts.map((a) => [a.id, a.name]));
    return serializeTransactionsToCsv(rows, nameMap);
  };

  return {
    monthTransactions,
    filtered,
    runningRows,
    openingBaseCents,
    accountById,
    selectedAccountId,
    setSelectedAccountId,
    statusFilter,
    setStatusFilter,
    query,
    setQuery,
    sortAscending,
    setSortAscending,
    createTransaction,
    deleteTransaction,
    togglePaid,
    buildCsv,
  };
}
