import { addMonthsToKey, toMonthKey } from '../domain/money';
import type {
  FinanceRecurrence,
  FinanceTransaction,
  TransactionType,
} from '../domain/types';

/** JSON payload persisted inside `FinanceRecurrence.transactionTemplateJson`. */
export interface RecurrenceTemplate {
  name: string;
  category: string;
  amountCents: number;
  type: TransactionType;
  accountId: string;
  targetAccountId?: string | null;
  notes: string;
  dayOfMonth: number;
  dueDayOfMonth: number;
  /** Optional list of `YYYY-MM` months explicitly deleted (`onlyThis`). */
  excludedMonths?: string[];
}

const MAX_CUMULATIVE_EXPANSION_MONTHS = 240;

function clampDateInMonth(monthKey: string, day: number): string {
  const [yStr, mStr] = monthKey.split('-');
  const y = Number(yStr);
  const mIdx = Number(mStr) - 1;
  const maxDay = new Date(y, mIdx + 1, 0).getDate();
  const d = Math.min(Math.max(1, day), maxDay);
  return `${yStr}-${mStr}-${String(d).padStart(2, '0')}`;
}

function parseTemplate(rule: FinanceRecurrence): RecurrenceTemplate | null {
  try {
    return JSON.parse(rule.transactionTemplateJson) as RecurrenceTemplate;
  } catch {
    return null;
  }
}

function buildProjectedOccurrence(
  rule: FinanceRecurrence,
  tpl: RecurrenceTemplate,
  mk: string,
): FinanceTransaction {
  return {
    id: `proj_${rule.id}_${mk}`,
    name: tpl.name,
    category: tpl.category,
    amountCents: tpl.amountCents,
    date: clampDateInMonth(mk, tpl.dayOfMonth),
    dueDate: clampDateInMonth(mk, tpl.dueDayOfMonth),
    type: tpl.type,
    accountId: tpl.accountId,
    targetAccountId: tpl.targetAccountId ?? null,
    status: 'planned',
    notes: tpl.notes,
    recurrence: 'monthly',
    seriesId: rule.id,
    installmentGroupId: null,
    installmentNumber: 1,
    installmentCount: 1,
    projected: true,
  };
}

function indexMaterialized(transactions: readonly FinanceTransaction[]): Set<string> {
  const materializedKeys = new Set<string>();
  for (const tx of transactions) {
    if (tx.seriesId) {
      materializedKeys.add(`${tx.seriesId}:${toMonthKey(tx.dueDate)}`);
    }
  }
  return materializedKeys;
}

/**
 * Projects virtual occurrences of active monthly `FinanceRecurrence` rules
 * across `[startMonthKey .. startMonthKey + months - 1]`, skipping any month
 * that already has a materialized transaction or an explicit exclusion.
 */
export function expandTransactionsWithRecurrences(params: {
  transactions: readonly FinanceTransaction[];
  recurrences: readonly FinanceRecurrence[];
  startMonthKey: string;
  months?: number;
}): FinanceTransaction[] {
  const span = Math.max(1, params.months ?? 1);
  const targetMonths: string[] = [];
  for (let i = 0; i < span; i++) {
    targetMonths.push(addMonthsToKey(params.startMonthKey, i));
  }

  const materializedKeys = indexMaterialized(params.transactions);
  const projected: FinanceTransaction[] = [];

  for (const rule of params.recurrences) {
    if (rule.status !== 'active' || rule.deletedAt) continue;
    const tpl = parseTemplate(rule);
    if (!tpl) continue;
    const startMonth = toMonthKey(rule.startsOn);
    const endMonth = rule.endsOn ? toMonthKey(rule.endsOn) : null;
    const excluded = new Set(tpl.excludedMonths ?? []);

    for (const mk of targetMonths) {
      if (mk < startMonth) continue;
      if (endMonth && mk > endMonth) continue;
      if (excluded.has(mk)) continue;
      if (materializedKeys.has(`${rule.id}:${mk}`)) continue;
      projected.push(buildProjectedOccurrence(rule, tpl, mk));
    }
  }

  return [...params.transactions, ...projected];
}

/**
 * Projects ALL virtual occurrences of active monthly `FinanceRecurrence` rules
 * from each rule's `startsOn` month through `throughMonthKey`.
 *
 * Used for cumulative month-aware balances, carried-over unpaid invoices, and
 * multi-month projections so stepping forward across months always reflects
 * every intervening month's recurring cash flows and card charges.
 */
export function expandTransactionsThroughMonth(params: {
  transactions: readonly FinanceTransaction[];
  recurrences: readonly FinanceRecurrence[];
  throughMonthKey: string;
}): FinanceTransaction[] {
  const materializedKeys = indexMaterialized(params.transactions);
  const projected: FinanceTransaction[] = [];

  for (const rule of params.recurrences) {
    if (rule.status !== 'active' || rule.deletedAt) continue;
    const tpl = parseTemplate(rule);
    if (!tpl) continue;

    const startMonth = toMonthKey(rule.startsOn);
    if (params.throughMonthKey < startMonth) continue;
    const endMonth = rule.endsOn && rule.endsOn.slice(0, 7) < params.throughMonthKey
      ? toMonthKey(rule.endsOn)
      : params.throughMonthKey;
    const excluded = new Set(tpl.excludedMonths ?? []);

    let mk = startMonth;
    let steps = 0;
    while (mk <= endMonth && steps < MAX_CUMULATIVE_EXPANSION_MONTHS) {
      if (!excluded.has(mk) && !materializedKeys.has(`${rule.id}:${mk}`)) {
        projected.push(buildProjectedOccurrence(rule, tpl, mk));
      }
      mk = addMonthsToKey(mk, 1);
      steps++;
    }
  }

  return [...params.transactions, ...projected];
}
