import { todayIso } from '../api/types';

const SHORT_MONTHS_UPPER = [
  'JAN', 'FEV', 'MAR', 'ABR', 'MAI', 'JUN',
  'JUL', 'AGO', 'SET', 'OUT', 'NOV', 'DEZ',
];

function yesterdayIso(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/**
 * Formats an ISO date (`YYYY-MM-DD`) into a concise Classic Ledger group heading:
 * `HOJE · 30 DEZ`, `ONTEM · 29 DEZ`, or `28 DEZ`.
 */
export function formatDateGroupHeader(iso: string, today = todayIso(), yesterday = yesterdayIso()): string {
  const parts = iso.split('-');
  if (parts.length < 3) return iso.toUpperCase();
  const monthIdx = Math.max(0, Math.min(11, Number(parts[1]) - 1));
  const dayMonth = `${parts[2]} ${SHORT_MONTHS_UPPER[monthIdx]}`;
  if (iso === today) return `HOJE · ${dayMonth}`;
  if (iso === yesterday) return `ONTEM · ${dayMonth}`;
  return dayMonth;
}

export interface DateGroup<T> {
  dateIso: string;
  label: string;
  items: T[];
}

/**
 * Groups an already-ordered list of items by ISO date while preserving relative order.
 * Consecutive items sharing the same date are combined into one section; non-consecutive
 * dates create separate chronological sections if the source list is sorted descending/ascending.
 */
export function groupByDate<T>(items: T[], getDateIso: (item: T) => string): DateGroup<T>[] {
  const today = todayIso();
  const yesterday = yesterdayIso();
  const groups: DateGroup<T>[] = [];
  const byKey = new Map<string, DateGroup<T>>();

  for (const item of items) {
    const dateIso = getDateIso(item);
    let group = byKey.get(dateIso);
    if (!group) {
      group = {
        dateIso,
        label: formatDateGroupHeader(dateIso, today, yesterday),
        items: [],
      };
      byKey.set(dateIso, group);
      groups.push(group);
    }
    group.items.push(item);
  }

  return groups;
}
