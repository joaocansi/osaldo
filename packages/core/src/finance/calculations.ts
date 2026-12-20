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
  currentBalanceCents: number;
  monthIncomeCents: number;
  monthExpenseCents: number;
  monthNetDeltaCents: number;
  plannedInflowCents: number;
  plannedOutflowCents: number;
  projectedBalanceCents: number;
}

export interface CardInvoiceSummary {
  card: FinanceAccount;
  period: string;
  totalChargesCents: number;
  paidCents: number;
  remainingCents: number;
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

/** Computes settled current cash balance (integer cents) for a non-card account. */
export function computeCashAccountBalanceCents(
  account: FinanceAccount,
  transactions: readonly FinanceTransaction[],
): number {
  let balance = account.openingBalanceCents;
  for (const tx of transactions) {
    if (tx.status !== 'paid') continue;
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

/** Computes monthly summary & projection for a cash account. */
export function computeCashAccountOverview(
  account: FinanceAccount,
  transactions: readonly FinanceTransaction[],
  monthKey: string,
): CashAccountOverview {
  const currentBalanceCents = computeCashAccountBalanceCents(account, transactions);
  let monthIncomeCents = 0;
  let monthExpenseCents = 0;
  let plannedInflowCents = 0;
  let plannedOutflowCents = 0;

  for (const tx of transactions) {
    const txMonth = toMonthKey(tx.type === 'cardPayment' ? tx.date : tx.dueDate);
    if (txMonth !== monthKey) continue;
    const isPaid = tx.status === 'paid';
    if (tx.type === 'income' && tx.accountId === account.id) {
      monthIncomeCents += tx.amountCents;
      if (!isPaid) plannedInflowCents += tx.amountCents;
    } else if ((tx.type === 'expense' || tx.type === 'cardPayment') && tx.accountId === account.id) {
      monthExpenseCents += tx.amountCents;
      if (!isPaid) plannedOutflowCents += tx.amountCents;
    } else if (tx.type === 'transfer') {
      if (tx.accountId === account.id && !isPaid) plannedOutflowCents += tx.amountCents;
      if (tx.targetAccountId === account.id && !isPaid) plannedInflowCents += tx.amountCents;
    }
  }

  return {
    account,
    currentBalanceCents,
    monthIncomeCents,
    monthExpenseCents,
    monthNetDeltaCents: monthIncomeCents - monthExpenseCents,
    plannedInflowCents,
    plannedOutflowCents,
    projectedBalanceCents: currentBalanceCents + plannedInflowCents - plannedOutflowCents,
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

/** Computes invoice totals, remaining balance, and available limit for a card. */
export function computeCardInvoiceSummary(
  card: FinanceAccount,
  transactions: readonly FinanceTransaction[],
  period: string,
): CardInvoiceSummary {
  let totalChargesCents = 0;
  let paidCents = 0;
  let allOpenChargesCents = 0;
  let allPaidCents = 0;

  for (const tx of transactions) {
    if (tx.type === 'expense' && tx.accountId === card.id) {
      allOpenChargesCents += tx.amountCents;
      if (toMonthKey(tx.dueDate) === period) totalChargesCents += tx.amountCents;
    } else if (tx.type === 'cardPayment' && tx.targetAccountId === card.id) {
      allPaidCents += tx.amountCents;
      if (toMonthKey(tx.dueDate) === period) paidCents += tx.amountCents;
    }
  }

  const remainingCents = Math.max(0, totalChargesCents - paidCents);
  const totalUsedCents = Math.max(0, allOpenChargesCents - allPaidCents);
  const availableLimitCents = card.creditLimitCents - totalUsedCents;
  const usageRatio = card.creditLimitCents > 0 ? totalUsedCents / card.creditLimitCents : 0;

  return {
    card,
    period,
    totalChargesCents,
    paidCents,
    remainingCents,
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
