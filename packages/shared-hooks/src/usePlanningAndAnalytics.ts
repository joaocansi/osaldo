import { useMemo, useState } from 'react';
import {
  addMonthsToKey,
  computeBudgetStatuses,
  computeCashFlowProjection,
  computeSpendingConcentration,
  expandTransactionsThroughMonth,
  expandTransactionsWithRecurrences,
  toMonthKey,
  type FinanceTransaction,
} from '@saldo/core';
import { useSaldo } from './context';
import { useCashAccounts, useCreditCards } from './useAccountsAndCards';

export type FixedFilterKind = 'all' | 'recurring' | 'installment';

/** Hook for monthly recurring bills and installment purchases (`Fixos & Agenda`). */
export function useFixedAndInstallments() {
  const { snapshot, month } = useSaldo();
  const [filterKind, setFilterKind] = useState<FixedFilterKind>('all');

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

  const allFixed = useMemo(
    () =>
      expandedTx
        .filter(
          (t) =>
            t.type === 'expense' &&
            toMonthKey(t.dueDate) === month &&
            (Boolean(t.seriesId) || t.installmentCount > 1),
        )
        .sort((a, b) => a.dueDate.localeCompare(b.dueDate)),
    [expandedTx, month],
  );

  const items = useMemo(() => {
    if (filterKind === 'recurring') return allFixed.filter((t) => Boolean(t.seriesId));
    if (filterKind === 'installment') return allFixed.filter((t) => t.installmentCount > 1);
    return allFixed;
  }, [allFixed, filterKind]);

  const totalCommittedCents = useMemo(
    () => allFixed.reduce((sum, t) => sum + t.amountCents, 0),
    [allFixed],
  );

  return { allFixed, items, filterKind, setFilterKind, totalCommittedCents };
}

/** Hook for monthly category budgets with live threshold alerts (`ok`, `warning`, `exceeded`). */
export function useBudgets() {
  const { snapshot, store, month, refresh } = useSaldo();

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

  const statuses = useMemo(
    () => computeBudgetStatuses(snapshot.budgets, expandedTx, month),
    [snapshot.budgets, expandedTx, month],
  );

  const saveBudget = async (input: { id?: string; category: string; limitCents: number }) => {
    const saved = await store.finance.saveBudget(input);
    await refresh();
    return saved;
  };

  const deleteBudget = async (id: string) => {
    await store.finance.deleteBudget(id);
    await refresh();
  };

  return { statuses, saveBudget, deleteBudget };
}

/** Hook computing projections, spending concentration, and expense X-ray across Classic & Modern. */
export function useAnalytics(projectionMonths = 4) {
  const { snapshot, month } = useSaldo();
  const { totals: cash } = useCashAccounts();
  const { totals: cards } = useCreditCards();

  const expandedRangeTx = useMemo(
    () =>
      expandTransactionsThroughMonth({
        transactions: snapshot.transactions,
        recurrences: snapshot.recurrences,
        throughMonthKey: addMonthsToKey(month, Math.max(0, projectionMonths - 1)),
      }),
    [snapshot.transactions, snapshot.recurrences, month, projectionMonths],
  );

  const monthTransactions = useMemo(
    () =>
      expandedRangeTx.filter(
        (t) => toMonthKey(t.type === 'cardPayment' ? t.date : t.dueDate) === month,
      ),
    [expandedRangeTx, month],
  );

  // Month-aware available balance arriving in `month` (cash arriving minus prior unpaid card invoices)
  // and end-of-month projected free-to-spend balance (after this month's pending + all unpaid card invoices through `month`).
  const availableBalanceForMonthCents = cash.balanceCents - cards.priorOpenInvoicesCents;
  const projectedAfterCardsCents = cash.projectedCents - cards.totalCumulativeOpenInvoicesCents;

  const projections = useMemo(
    () =>
      computeCashFlowProjection({
        transactions: expandedRangeTx,
        startMonthKey: month,
        months: projectionMonths,
        projectedMonth0BalanceCents: projectedAfterCardsCents,
      }),
    [expandedRangeTx, month, projectionMonths, projectedAfterCardsCents],
  );

  const concentration = useMemo(
    () => computeSpendingConcentration(monthTransactions),
    [monthTransactions],
  );

  const expenseXRay = useMemo(() => {
    let fixedCents = 0;
    let installmentCents = 0;
    let variableCents = 0;
    for (const tx of monthTransactions) {
      if (tx.type !== 'expense') continue;
      if (tx.seriesId) fixedCents += tx.amountCents;
      else if (tx.installmentCount > 1) installmentCents += tx.amountCents;
      else variableCents += tx.amountCents;
    }
    const total = fixedCents + installmentCents + variableCents;
    return { fixedCents, installmentCents, variableCents, totalCents: total };
  }, [monthTransactions]);

  return {
    availableBalanceForMonthCents,
    projectedAfterCardsCents,
    projections,
    concentration,
    expenseXRay,
    monthTransactions,
  };
}

/** Persistent `Lista` vs `Agenda` state with day selection for pre-filling new transactions. */
export function useAgendaView(monthTransactions: readonly FinanceTransaction[]) {
  const [viewMode, setViewMode] = useState<'list' | 'agenda'>('list');
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  const byDate = useMemo(() => {
    const map = new Map<string, FinanceTransaction[]>();
    for (const tx of monthTransactions) {
      const list = map.get(tx.date) ?? [];
      list.push(tx);
      map.set(tx.date, list);
    }
    return map;
  }, [monthTransactions]);

  return { viewMode, setViewMode, selectedDate, setSelectedDate, byDate };
}
