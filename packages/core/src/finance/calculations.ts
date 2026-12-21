import {
  addMonthsToKey,
  formatShortDate,
  toMonthKey,
} from '../domain/money';
import type {
  FinanceAccount,
  FinanceBudget,
  FinanceTransaction,
} from '../domain/types';

export interface CashAccountOverview {
  account: FinanceAccount;
  /** Starting balance entering `monthKey` (carries forward prior months when projecting ahead). */
  openingBalanceCents: number;
  /** Settled/carried-over balance for `monthKey`. */
  currentBalanceCents: number;
  monthIncomeCents: number;
  monthExpenseCents: number;
  monthNetDeltaCents: number;
  plannedInflowCents: number;
  plannedOutflowCents: number;
  /** End-of-month projected balance for `monthKey` (cumulative across prior months when future). */
  projectedBalanceCents: number;
}

export type CardInvoiceStatus = 'empty' | 'open' | 'partial' | 'paid';

/** Returns user-facing pt-BR label for a credit card invoice status. */
export function invoiceStatusLabel(status: CardInvoiceStatus): string {
  switch (status) {
    case 'paid':
      return 'Paga';
    case 'partial':
      return 'Aberta (parcial)';
    case 'open':
      return 'Aberta';
    default:
      return 'Sem lançamentos';
  }
}

export interface CardInvoiceSummary {
  card: FinanceAccount;
  period: string;
  totalChargesCents: number;
  paidCents: number;
  remainingCents: number;
  /** Invoice payment status: `empty`, `open`, `partial` (still open!), or `paid`. */
  invoiceStatus: CardInvoiceStatus;
  /** Purchases billed to this card in `period`. */
  charges: FinanceTransaction[];
  /** Payments (`cardPayment`) applied to this card's `period` invoice regardless of payment date. */
  payments: FinanceTransaction[];
  /** Sum of all unpaid invoice balances for this card across all periods `<= period`. */
  cumulativeUnpaidThroughPeriodCents: number;
  availableLimitCents: number;
  usageRatio: number;
}

export interface InvoicePaymentValidation {
  isValid: boolean;
  error?: string;
  requiresNegativeBalanceConfirmation: boolean;
  resultingBalanceCents: number;
}

export interface RunningLedgerRow {
  tx: FinanceTransaction;
  runningBalanceCents: number;
}

export interface CashFlowProjectionRow {
  monthKey: string;
  incomeCents: number;
  expenseCents: number;
  fixedCents: number;
  netCents: number;
  endBalanceCents: number;
}

export interface SpendingConcentration {
  totalExpenseCents: number;
  buckets: readonly [
    { label: string; count: number; totalCents: number; percent: number },
    { label: string; count: number; totalCents: number; percent: number },
    { label: string; count: number; totalCents: number; percent: number },
  ];
  topCategories: Array<{ category: string; count: number; totalCents: number; percent: number }>;
}

export interface BudgetStatusItem {
  budget: FinanceBudget;
  spentCents: number;
  remainingCents: number;
  usagePercent: number;
  status: 'ok' | 'warning' | 'exceeded';
}

/** Computes settled cash balance (integer cents) for a non-card account, optionally capped at `throughMonthKey`. */
export function computeCashAccountBalanceCents(
  account: FinanceAccount,
  transactions: readonly FinanceTransaction[],
  throughMonthKey?: string,
): number {
  let balance = account.openingBalanceCents;
  for (const tx of transactions) {
    if (tx.status !== 'paid') continue;
    if (throughMonthKey) {
      const txMonth = toMonthKey(tx.type === 'cardPayment' ? tx.date : tx.dueDate);
      if (txMonth > throughMonthKey) continue;
    }
    if (tx.type === 'income' && tx.accountId === account.id) {
      balance += tx.amountCents;
    } else if ((tx.type === 'expense' || tx.type === 'cardPayment') && tx.accountId === account.id) {
      balance -= tx.amountCents;
    } else if (tx.type === 'transfer') {
      if (tx.accountId === account.id) balance -= tx.amountCents;
      if (tx.targetAccountId === account.id) balance += tx.amountCents;
    }
  }
  return balance;
}

/**
 * Computes month-aware summary & cumulative projection for a cash account.
 * When `monthKey` is in the future relative to `referenceMonthKey`, carries forward
 * every prior month's settled and unpaid/projected cash flows so navigating across
 * months always reflects the true balance on that target date.
 */
export function computeCashAccountOverview(
  account: FinanceAccount,
  transactions: readonly FinanceTransaction[],
  monthKey: string,
  referenceMonthKey: string = toMonthKey(new Date()),
): CashAccountOverview {
  const prevMonthKey = addMonthsToKey(monthKey, -1);
  const settledThroughMonth = computeCashAccountBalanceCents(account, transactions, monthKey);
  const settledBeforeMonth = computeCashAccountBalanceCents(account, transactions, prevMonthKey);

  let monthIncomeCents = 0;
  let monthExpenseCents = 0;
  let plannedInflowCents = 0;
  let plannedOutflowCents = 0;
  let priorUnpaidDeltaCents = 0;

  for (const tx of transactions) {
    const txMonth = toMonthKey(tx.type === 'cardPayment' ? tx.date : tx.dueDate);
    if (txMonth > monthKey) continue;

    const isPaid = tx.status === 'paid';
    let signedDelta = 0;
    if (tx.type === 'income' && tx.accountId === account.id) {
      signedDelta = tx.amountCents;
      if (txMonth === monthKey) {
        monthIncomeCents += tx.amountCents;
        if (!isPaid) plannedInflowCents += tx.amountCents;
      }
    } else if ((tx.type === 'expense' || tx.type === 'cardPayment') && tx.accountId === account.id) {
      signedDelta = -tx.amountCents;
      if (txMonth === monthKey) {
        monthExpenseCents += tx.amountCents;
        if (!isPaid) plannedOutflowCents += tx.amountCents;
      }
    } else if (tx.type === 'transfer') {
      if (tx.accountId === account.id) {
        signedDelta -= tx.amountCents;
        if (txMonth === monthKey && !isPaid) plannedOutflowCents += tx.amountCents;
      }
      if (tx.targetAccountId === account.id) {
        signedDelta += tx.amountCents;
        if (txMonth === monthKey && !isPaid) plannedInflowCents += tx.amountCents;
      }
    }

    if (!isPaid && txMonth < monthKey && monthKey >= referenceMonthKey) {
      priorUnpaidDeltaCents += signedDelta;
    }
  }

  const isPastMonth = monthKey < referenceMonthKey;
  const openingBalanceCents = isPastMonth
    ? settledBeforeMonth
    : settledBeforeMonth + priorUnpaidDeltaCents;
  const currentBalanceCents = isPastMonth
    ? settledThroughMonth
    : settledThroughMonth + priorUnpaidDeltaCents;
  const projectedBalanceCents = isPastMonth
    ? settledThroughMonth
    : currentBalanceCents + plannedInflowCents - plannedOutflowCents;

  return {
    account,
    openingBalanceCents,
    currentBalanceCents,
    monthIncomeCents,
    monthExpenseCents,
    monthNetDeltaCents: monthIncomeCents - monthExpenseCents,
    plannedInflowCents,
    plannedOutflowCents,
    projectedBalanceCents,
  };
}

/** Resolves the invoice due date (`YYYY-MM-DD`) for a credit card purchase. */
export function resolveCardInvoiceDueDate(
  purchaseDateIso: string,
  closingDay: number,
  dueDay: number,
): string {
  const [yStr, mStr, dStr] = purchaseDateIso.split('-');
  const year = Number(yStr);
  const monthIdx = Number(mStr) - 1;
  const day = Number(dStr);
  const cycleOffset = day >= closingDay ? 1 : 0;
  const dueOffset = dueDay < closingDay ? cycleOffset + 1 : cycleOffset;
  const target = new Date(year, monthIdx + dueOffset, 1);
  const maxDay = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
  const clamped = Math.min(Math.max(dueDay, 1), maxDay);
  const mm = String(target.getMonth() + 1).padStart(2, '0');
  const dd = String(clamped).padStart(2, '0');
  return `${target.getFullYear()}-${mm}-${dd}`;
}

/** Computes invoice totals, status, charges, payments, cumulative unpaid through `period`, and available limit. */
export function computeCardInvoiceSummary(
  card: FinanceAccount,
  transactions: readonly FinanceTransaction[],
  period: string,
): CardInvoiceSummary {
  let totalChargesCents = 0;
  let paidCents = 0;
  let allOpenChargesCents = 0;
  let allPaidCents = 0;
  const charges: FinanceTransaction[] = [];
  const payments: FinanceTransaction[] = [];
  const chargesByPeriod = new Map<string, number>();
  const paidByPeriod = new Map<string, number>();

  for (const tx of transactions) {
    if (tx.type === 'expense' && tx.accountId === card.id) {
      const txPeriod = toMonthKey(tx.dueDate);
      allOpenChargesCents += tx.amountCents;
      if (txPeriod === period) {
        totalChargesCents += tx.amountCents;
        charges.push(tx);
      }
      if (txPeriod <= period) {
        chargesByPeriod.set(txPeriod, (chargesByPeriod.get(txPeriod) ?? 0) + tx.amountCents);
      }
    } else if (tx.type === 'cardPayment' && tx.targetAccountId === card.id) {
      const txPeriod = toMonthKey(tx.dueDate);
      allPaidCents += tx.amountCents;
      if (txPeriod === period) {
        paidCents += tx.amountCents;
        payments.push(tx);
      }
      if (txPeriod <= period) {
        paidByPeriod.set(txPeriod, (paidByPeriod.get(txPeriod) ?? 0) + tx.amountCents);
      }
    }
  }

  charges.sort((a, b) => a.date.localeCompare(b.date));
  payments.sort((a, b) => a.date.localeCompare(b.date));

  let cumulativeUnpaidThroughPeriodCents = 0;
  for (const [pKey, charged] of chargesByPeriod.entries()) {
    const pPaid = paidByPeriod.get(pKey) ?? 0;
    cumulativeUnpaidThroughPeriodCents += Math.max(0, charged - pPaid);
  }

  const remainingCents = Math.max(0, totalChargesCents - paidCents);
  const invoiceStatus: CardInvoiceStatus =
    totalChargesCents === 0 && paidCents === 0
      ? 'empty'
      : remainingCents === 0
        ? 'paid'
        : paidCents > 0
          ? 'partial'
          : 'open';

  const totalUsedCents = Math.max(0, allOpenChargesCents - allPaidCents);
  const availableLimitCents = card.creditLimitCents - totalUsedCents;
  const usageRatio = card.creditLimitCents > 0 ? totalUsedCents / card.creditLimitCents : 0;

  return {
    card,
    period,
    totalChargesCents,
    paidCents,
    remainingCents,
    invoiceStatus,
    charges,
    payments,
    cumulativeUnpaidThroughPeriodCents,
    availableLimitCents,
    usageRatio,
  };
}

/** Validates a credit card invoice payment and detects negative source balances. */
export function validateInvoicePayment(params: {
  sourceAccount: FinanceAccount | undefined;
  amountCents: number;
  transactions: readonly FinanceTransaction[];
}): InvoicePaymentValidation {
  if (!params.sourceAccount || params.sourceAccount.kind === 'card') {
    return {
      isValid: false,
      error: 'Selecione uma conta de origem válida.',
      requiresNegativeBalanceConfirmation: false,
      resultingBalanceCents: 0,
    };
  }
  if (!Number.isInteger(params.amountCents) || params.amountCents <= 0) {
    return {
      isValid: false,
      error: 'Informe um valor de pagamento maior que zero.',
      requiresNegativeBalanceConfirmation: false,
      resultingBalanceCents: 0,
    };
  }
  const current = computeCashAccountBalanceCents(params.sourceAccount, params.transactions);
  const resultingBalanceCents = current - params.amountCents;
  return {
    isValid: true,
    requiresNegativeBalanceConfirmation: resultingBalanceCents < 0,
    resultingBalanceCents,
  };
}

/** Computes cumulative running balance rows for the Ledger Register (`Razão`). */
export function computeRunningLedger(params: {
  transactions: readonly FinanceTransaction[];
  openingBaseCents: number;
  selectedAccountId?: string | null;
}): RunningLedgerRow[] {
  let running = params.openingBaseCents;
  return params.transactions.map((tx) => {
    if (tx.type === 'income') {
      running += tx.amountCents;
    } else if (tx.type === 'expense' || tx.type === 'cardPayment') {
      running -= tx.amountCents;
    } else if (tx.type === 'transfer' && params.selectedAccountId) {
      if (tx.targetAccountId === params.selectedAccountId) running += tx.amountCents;
      if (tx.accountId === params.selectedAccountId) running -= tx.amountCents;
    }
    return { tx, runningBalanceCents: running };
  });
}

/** Computes N-month cash-flow projection anchored at month 0 projected balance. */
export function computeCashFlowProjection(params: {
  transactions: readonly FinanceTransaction[];
  startMonthKey: string;
  months: number;
  projectedMonth0BalanceCents: number;
}): CashFlowProjectionRow[] {
  let cumulative = params.projectedMonth0BalanceCents;
  const rows: CashFlowProjectionRow[] = [];

  for (let i = 0; i < params.months; i++) {
    const mk = addMonthsToKey(params.startMonthKey, i);
    let incomeCents = 0;
    let expenseCents = 0;
    let fixedCents = 0;

    for (const tx of params.transactions) {
      if (tx.type === 'cardPayment' || toMonthKey(tx.dueDate) !== mk) continue;
      if (tx.type === 'income') incomeCents += tx.amountCents;
      if (tx.type === 'expense') {
        expenseCents += tx.amountCents;
        if (tx.seriesId || tx.installmentCount > 1) fixedCents += tx.amountCents;
      }
    }

    const netCents = incomeCents - expenseCents;
    cumulative = i === 0 ? params.projectedMonth0BalanceCents : cumulative + netCents;
    rows.push({
      monthKey: mk,
      incomeCents,
      expenseCents,
      fixedCents,
      netCents,
      endBalanceCents: cumulative,
    });
  }
  return rows;
}

/** Computes monthly spending concentration across days 1-10, 11-20, 21-31 + category rank. */
export function computeSpendingConcentration(
  monthTransactions: readonly FinanceTransaction[],
): SpendingConcentration {
  const expenses = monthTransactions.filter((t) => t.type === 'expense');
  const totalExpenseCents = expenses.reduce((sum, t) => sum + t.amountCents, 0);
  const counts = [0, 0, 0];
  const totals = [0, 0, 0];
  const catMap = new Map<string, { count: number; totalCents: number }>();

  for (const tx of expenses) {
    const day = Number(tx.date.split('-')[2] ?? 1);
    const idx = day <= 10 ? 0 : day <= 20 ? 1 : 2;
    counts[idx] = (counts[idx] ?? 0) + 1;
    totals[idx] = (totals[idx] ?? 0) + tx.amountCents;
    const prev = catMap.get(tx.category) ?? { count: 0, totalCents: 0 };
    catMap.set(tx.category, {
      count: prev.count + 1,
      totalCents: prev.totalCents + tx.amountCents,
    });
  }

  const pct = (v: number) => (totalExpenseCents > 0 ? (v / totalExpenseCents) * 100 : 0);
  const topCategories = [...catMap.entries()]
    .map(([category, v]) => ({ category, ...v, percent: pct(v.totalCents) }))
    .sort((a, b) => b.totalCents - a.totalCents);

  return {
    totalExpenseCents,
    buckets: [
      { label: 'Início do mês (dias 1–10)', count: counts[0]!, totalCents: totals[0]!, percent: pct(totals[0]!) },
      { label: 'Meio do mês (dias 11–20)', count: counts[1]!, totalCents: totals[1]!, percent: pct(totals[1]!) },
      { label: 'Final do mês (dias 21–31)', count: counts[2]!, totalCents: totals[2]!, percent: pct(totals[2]!) },
    ],
    topCategories,
  };
}

/** Computes monthly budget progress and warning thresholds (`ok`, `warning`, `exceeded`). */
export function computeBudgetStatuses(
  budgets: readonly FinanceBudget[],
  transactions: readonly FinanceTransaction[],
  monthKey: string,
): BudgetStatusItem[] {
  const spentByCat = new Map<string, number>();
  for (const tx of transactions) {
    if (tx.type === 'expense' && toMonthKey(tx.dueDate) === monthKey) {
      spentByCat.set(tx.category, (spentByCat.get(tx.category) ?? 0) + tx.amountCents);
    }
  }
  return budgets.map((budget) => {
    const spentCents = spentByCat.get(budget.category) ?? 0;
    const remainingCents = budget.limitCents - spentCents;
    const usagePercent = budget.limitCents > 0 ? Math.round((spentCents / budget.limitCents) * 100) : 0;
    const status = remainingCents < 0 ? 'exceeded' : usagePercent >= 80 ? 'warning' : 'ok';
    return { budget, spentCents, remainingCents, usagePercent, status };
  });
}

/** Serializes filtered transactions to Brazilian semicolon-delimited CSV. */
export function serializeTransactionsToCsv(
  transactions: readonly FinanceTransaction[],
  accountNames: ReadonlyMap<string, string>,
): string {
  const lines = ['data;vencimento;status;descricao;categoria;conta;tipo;valor'];
  for (const tx of transactions) {
    const acc = accountNames.get(tx.accountId) ?? tx.accountId;
    const val = (tx.amountCents / 100).toFixed(2);
    lines.push(
      `${formatShortDate(tx.date)};${formatShortDate(tx.dueDate)};${tx.status};` +
        `${tx.name.replace(/;/g, ',')};${tx.category};${acc};${tx.type};${val}`,
    );
  }
  return lines.join('\n');
}
