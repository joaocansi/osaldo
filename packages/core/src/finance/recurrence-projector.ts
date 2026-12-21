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

function clampDateInMonth(monthKey: string, day: number): string {
  const [yStr, mStr] = monthKey.split('-');
  const y = Number(yStr);
  const mIdx = Number(mStr) - 1;
  const maxDay = new Date(y, mIdx + 1, 0).getDate();
  const d = Math.min(Math.max(1, day), maxDay);
  return `${yStr}-${mStr}-${String(d).padStart(2, '0')}`;
}

/**
 * Projects virtual occurrences of active monthly `FinanceRecurrence` rules
 * across `[startMonthKey .. startMonthKey + months - 1]`, skipping any month
 * that already has a materialized transaction or an explicit exclusion.
 *
 * This guarantees recurring transactions persist across ALL future months
 * without bloating SQLite with static copies.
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

  // Index existing materialized occurrences by `${seriesId}:${YYYY-MM}`.
  const materializedKeys = new Set<string>();
  for (const tx of params.transactions) {
    if (tx.seriesId) {
      materializedKeys.add(`${tx.seriesId}:${toMonthKey(tx.dueDate)}`);
    }
  }

  const projected: FinanceTransaction[] = [];

  for (const rule of params.recurrences) {
    if (rule.status !== 'active' || rule.deletedAt) continue;
    let tpl: RecurrenceTemplate;
    try {
      tpl = JSON.parse(rule.transactionTemplateJson) as RecurrenceTemplate;
    } catch {
      continue;
    }
    const startMonth = toMonthKey(rule.startsOn);
    const endMonth = rule.endsOn ? toMonthKey(rule.endsOn) : null;
    const excluded = new Set(tpl.excludedMonths ?? []);

    for (const mk of targetMonths) {
      if (mk < startMonth) continue;
      if (endMonth && mk > endMonth) continue;
      if (excluded.has(mk)) continue;
      if (materializedKeys.has(`${rule.id}:${mk}`)) continue;

      projected.push({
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
      });
    }
  }

  return [...params.transactions, ...projected];
}
