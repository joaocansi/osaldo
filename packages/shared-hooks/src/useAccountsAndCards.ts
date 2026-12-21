import { useMemo, useState } from 'react';
import {
  computeCardInvoiceSummary,
  computeCashAccountOverview,
  expandTransactionsWithRecurrences,
  type CardInvoiceSummary,
  type CashAccountOverview,
  type CreateAccountInput,
} from '@saldo/core';
import { useSaldo } from './context';

/** Hook providing derived cash-account summaries, category filtering, and CRUD actions. */
export function useCashAccounts() {
  const { snapshot, store, month, refresh } = useSaldo();
  const [filterKind, setFilterKind] = useState<string>('all');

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

  const cashAccounts = useMemo(
    () => snapshot.accounts.filter((a) => a.kind !== 'card' && !a.archived),
    [snapshot.accounts],
  );

  const overviews: CashAccountOverview[] = useMemo(
    () => cashAccounts.map((acc) => computeCashAccountOverview(acc, expandedTx, month)),
    [cashAccounts, expandedTx, month],
  );

  const filteredOverviews = useMemo(
    () =>
      filterKind === 'all'
        ? overviews
        : overviews.filter((o) => o.account.kind === filterKind),
    [overviews, filterKind],
  );

  const totals = useMemo(() => {
    let balanceCents = 0;
    let monthIncomeCents = 0;
    let monthExpenseCents = 0;
    let plannedInflowCents = 0;
    let plannedOutflowCents = 0;
    let projectedCents = 0;

    for (const o of overviews) {
      balanceCents += o.currentBalanceCents;
      monthIncomeCents += o.monthIncomeCents;
      monthExpenseCents += o.monthExpenseCents;
      plannedInflowCents += o.plannedInflowCents;
      plannedOutflowCents += o.plannedOutflowCents;
      projectedCents += o.projectedBalanceCents;
    }

    return {
      balanceCents,
      monthIncomeCents,
      monthExpenseCents,
      netDeltaCents: monthIncomeCents - monthExpenseCents,
      plannedInflowCents,
      plannedOutflowCents,
      projectedCents,
    };
  }, [overviews]);

  const saveAccount = async (input: CreateAccountInput) => {
    const saved = await store.finance.saveAccount(input);
    await refresh();
    return saved;
  };

  const deleteAccount = async (id: string) => {
    await store.finance.deleteAccount(id);
    await refresh();
  };

  return {
    cashAccounts,
    overviews,
    filteredOverviews,
    filterKind,
    setFilterKind,
    totals,
    saveAccount,
    deleteAccount,
  };
}

/** Hook providing derived credit card invoice summaries, limits, and payment actions. */
export function useCreditCards() {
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

  const cards = useMemo(
    () => snapshot.accounts.filter((a) => a.kind === 'card' && !a.archived),
    [snapshot.accounts],
  );

  const summaries: CardInvoiceSummary[] = useMemo(
    () => cards.map((card) => computeCardInvoiceSummary(card, expandedTx, month)),
    [cards, expandedTx, month],
  );

  const totals = useMemo(() => {
    let totalLimitCents = 0;
    let totalOpenInvoicesCents = 0;
    let totalAvailableCents = 0;

    for (const s of summaries) {
      totalLimitCents += s.card.creditLimitCents;
      totalOpenInvoicesCents += s.remainingCents;
      totalAvailableCents += s.availableLimitCents;
    }

    const usageRatio =
      totalLimitCents > 0 ? (totalLimitCents - totalAvailableCents) / totalLimitCents : 0;

    return { totalLimitCents, totalOpenInvoicesCents, totalAvailableCents, usageRatio };
  }, [summaries]);

  const payInvoice = async (params: {
    cardId: string;
    sourceAccountId: string;
    amountCents: number;
    paymentDate: string;
    invoiceDueDate: string;
    notes?: string;
    negativeBalanceConfirmed?: boolean;
  }) => {
    const tx = await store.finance.payCardInvoice(params);
    await refresh();
    return tx;
  };

  return { cards, summaries, totals, payInvoice };
}
