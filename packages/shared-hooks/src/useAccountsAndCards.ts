import { useMemo, useState } from 'react';
import {
  computeCardInvoiceSummary,
  computeCashAccountOverview,
  expandTransactionsThroughMonth,
  toMonthKey,
  type CardInvoiceSummary,
  type CashAccountOverview,
  type CreateAccountInput,
} from '@saldo/core';
import { useSaldo } from './context';

/** Hook providing month-aware cash-account summaries, total month flow (cash + cards), and CRUD actions. */
export function useCashAccounts() {
  const { snapshot, store, month, refresh } = useSaldo();
  const [filterKind, setFilterKind] = useState<string>('all');

  const todayMonth = useMemo(() => toMonthKey(new Date()), []);
  const isFutureMonth = month > todayMonth;

  const expandedTx = useMemo(
    () =>
      expandTransactionsThroughMonth({
        transactions: snapshot.transactions,
        recurrences: snapshot.recurrences,
        throughMonthKey: month,
      }),
    [snapshot.transactions, snapshot.recurrences, month],
  );

  const cashAccounts = useMemo(
    () => snapshot.accounts.filter((a) => a.kind !== 'card' && !a.archived),
    [snapshot.accounts],
  );

  const overviews: CashAccountOverview[] = useMemo(
    () => cashAccounts.map((acc) => computeCashAccountOverview(acc, expandedTx, month, todayMonth)),
    [cashAccounts, expandedTx, month, todayMonth],
  );

  const filteredOverviews = useMemo(
    () =>
      filterKind === 'all'
        ? overviews
        : overviews.filter((o) => o.account.kind === filterKind),
    [overviews, filterKind],
  );

  const totals = useMemo(() => {
    let openingBalanceCents = 0;
    let balanceCents = 0;
    let monthIncomeCents = 0;
    let monthExpenseCents = 0;
    let plannedInflowCents = 0;
    let plannedOutflowCents = 0;
    let projectedCents = 0;

    for (const o of overviews) {
      openingBalanceCents += o.openingBalanceCents;
      balanceCents += o.currentBalanceCents;
      monthIncomeCents += o.monthIncomeCents;
      monthExpenseCents += o.monthExpenseCents;
      plannedInflowCents += o.plannedInflowCents;
      plannedOutflowCents += o.plannedOutflowCents;
      projectedCents += o.projectedBalanceCents;
    }

    // Total monthly income & expenses across ALL accounts (cash + credit cards),
    // excluding `cardPayment` transfers so card spending is never double-counted.
    let totalMonthIncomeCents = 0;
    let totalMonthExpenseCents = 0;
    for (const tx of expandedTx) {
      if (tx.type === 'cardPayment' || tx.type === 'transfer') continue;
      if (toMonthKey(tx.dueDate) !== month) continue;
      if (tx.type === 'income') totalMonthIncomeCents += tx.amountCents;
      if (tx.type === 'expense') totalMonthExpenseCents += tx.amountCents;
    }

    return {
      openingBalanceCents,
      balanceCents,
      monthIncomeCents,
      monthExpenseCents,
      netDeltaCents: monthIncomeCents - monthExpenseCents,
      totalMonthIncomeCents,
      totalMonthExpenseCents,
      totalMonthNetDeltaCents: totalMonthIncomeCents - totalMonthExpenseCents,
      plannedInflowCents,
      plannedOutflowCents,
      projectedCents,
      isFutureMonth,
    };
  }, [overviews, expandedTx, month, isFutureMonth]);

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
    isFutureMonth,
    saveAccount,
    deleteAccount,
  };
}

/** Hook providing month-aware credit card invoice summaries, cumulative unpaid invoices, and payment actions. */
export function useCreditCards() {
  const { snapshot, store, month, refresh } = useSaldo();

  const expandedTx = useMemo(
    () =>
      expandTransactionsThroughMonth({
        transactions: snapshot.transactions,
        recurrences: snapshot.recurrences,
        throughMonthKey: month,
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
    let totalCumulativeOpenInvoicesCents = 0;
    let totalAvailableCents = 0;

    for (const s of summaries) {
      totalLimitCents += s.card.creditLimitCents;
      totalOpenInvoicesCents += s.remainingCents;
      totalCumulativeOpenInvoicesCents += s.cumulativeUnpaidThroughPeriodCents;
      totalAvailableCents += s.availableLimitCents;
    }

    const usageRatio =
      totalLimitCents > 0 ? (totalLimitCents - totalAvailableCents) / totalLimitCents : 0;

    return {
      totalLimitCents,
      totalOpenInvoicesCents,
      totalCumulativeOpenInvoicesCents,
      priorOpenInvoicesCents: Math.max(0, totalCumulativeOpenInvoicesCents - totalOpenInvoicesCents),
      totalAvailableCents,
      usageRatio,
    };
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
