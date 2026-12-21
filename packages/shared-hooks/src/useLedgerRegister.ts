import { useMemo, useState } from 'react';
import {
  computeRunningLedger,
  expandTransactionsWithRecurrences,
  serializeTransactionsToCsv,
  toMonthKey,
  type CreateTransactionInput,
  type EditScope,
  type FinanceTransaction,
  type UpdateTransactionPatch,
} from '@saldo/core';
import { useSaldo } from './context';
import { useCashAccounts, useCreditCards } from './useAccountsAndCards';

export type LedgerStatusFilter = 'all' | 'pending' | 'paid';

/**
 * Hook driving both Classic `Razão` and Modern `Extrato`:
 * infinite recurrence projection for the active month, account filtering,
 * search, sorting, running balance, scope-aware edit/delete, and CSV export.
 */
export function useLedgerRegister() {
  const { snapshot, store, month, refresh } = useSaldo();
  const { totals: cashTotals, overviews } = useCashAccounts();
  const { totals: cardTotals } = useCreditCards();

  const [selectedAccountId, setSelectedAccountId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<LedgerStatusFilter>('all');
  const [query, setQuery] = useState('');
  const [sortAscending, setSortAscending] = useState(true);

  const accountById = useMemo(
    () => new Map(snapshot.accounts.map((a) => [a.id, a])),
    [snapshot.accounts],
  );

  const expandedTx = useMemo(
    () =>
      expandTransactionsWithRecurrences({
        transactions: snapshot.transactions,
        recurrences: snapshot.recurrences,
        startMonthKey: month,
        months: 1,
      }),
    [snapshot.transactions, snapshot.recurrences, month],
  );

  const monthTransactions = useMemo(() => {
    const list = expandedTx.filter((t) => {
      const key = toMonthKey(t.type === 'cardPayment' ? t.date : t.dueDate);
      return key === month;
    });
    return [...list].sort((a, b) =>
      sortAscending ? a.date.localeCompare(b.date) : b.date.localeCompare(a.date),
    );
  }, [expandedTx, month, sortAscending]);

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
      return cashTotals.openingBalanceCents - cardTotals.priorOpenInvoicesCents;
    }
    const found = overviews.find((o) => o.account.id === selectedAccountId);
    return found ? found.openingBalanceCents : 0;
  }, [selectedAccountId, cashTotals, cardTotals.priorOpenInvoicesCents, overviews]);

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

  const updateTransaction = async (
    target: FinanceTransaction,
    patch: UpdateTransactionPatch,
    scope: EditScope = 'onlyThis',
  ) => {
    await store.finance.updateTransaction(target, patch, scope);
    await refresh();
  };

  const deleteTransaction = async (target: FinanceTransaction | string, scope: EditScope = 'onlyThis') => {
    await store.finance.deleteTransaction(target, scope);
    await refresh();
  };

  const togglePaid = async (target: FinanceTransaction | string) => {
    await store.finance.toggleTransactionPaid(target);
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
    updateTransaction,
    deleteTransaction,
    togglePaid,
    buildCsv,
  };
}
