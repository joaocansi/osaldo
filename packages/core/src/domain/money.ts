/**
 * Deterministic pt-BR currency and calendar helpers operating on integer cents
 * and ISO YYYY-MM-DD / YYYY-MM date strings.
 */

const MONTHS_PT = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
] as const;

const MONTHS_SHORT_PT = [
  'Jan',
  'Fev',
  'Mar',
  'Abr',
  'Mai',
  'Jun',
  'Jul',
  'Ago',
  'Set',
  'Out',
  'Nov',
  'Dez',
] as const;

/**
 * Formats integer cents as full Brazilian Real currency (`R$ 1.555.555,10` or
 * `-R$ 12.323,33`) without lossy compact suffixes.
 */
export function formatBRL(cents: number): string {
  const negative = cents < 0;
  const abs = Math.abs(Math.round(cents));
  const reais = Math.floor(abs / 100);
  const dec = String(abs % 100).padStart(2, '0');
  const grouped = String(reais).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${negative ? '-' : ''}R$ ${grouped},${dec}`;
}

/** Formats integer cents without the `R$ ` prefix for dense accounting cells. */
export function formatNumericBRL(cents: number): string {
  return formatBRL(cents).replace('R$ ', '');
}

/** Parses user-entered Brazilian currency strings (e.g. `1.234,56`) to integer cents. */
export function parseBRLToCents(raw: string): number | null {
  const cleaned = raw
    .trim()
    .replace(/R\$/gi, '')
    .replace(/\s+/g, '')
    .replace(/\./g, '')
    .replace(',', '.');
  if (!cleaned) return null;
  const num = Number(cleaned);
  if (!Number.isFinite(num)) return null;
  return Math.round(num * 100);
}

/**
 * Live ATM-style Brazilian currency input mask:
 * strips all non-numeric characters and formats digits as `1.111,11`.
 * Example: `'111111'` -> `{ display: '1.111,11', cents: 111111 }`.
 */
export function formatCentsDigitsInput(raw: string): { display: string; cents: number } {
  const digits = raw.replace(/\D/g, '').slice(0, 13);
  if (!digits) return { display: '', cents: 0 };
  const cents = Number(digits);
  if (!Number.isFinite(cents) || cents <= 0) return { display: '', cents: 0 };
  return { display: formatNumericBRL(cents), cents };
}

/** Formats an existing cents value for initial input display (`0` -> `''`). */
export function centsToInputDisplay(cents: number): string {
  if (!cents) return '';
  return formatNumericBRL(Math.abs(Math.round(cents)));
}

/** Returns `YYYY-MM` for a given `Date` or `YYYY-MM-DD` string. */
export function toMonthKey(input: Date | string): string {
  if (typeof input === 'string') return input.slice(0, 7);
  const y = input.getFullYear();
  const m = String(input.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

/** Returns `YYYY-MM-DD` in local calendar time. */
export function toIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Adds `delta` calendar months to a `YYYY-MM` key. */
export function addMonthsToKey(monthKey: string, delta: number): string {
  const [yStr, mStr] = monthKey.split('-');
  const date = new Date(Number(yStr), Number(mStr) - 1 + delta, 1);
  return toMonthKey(date);
}

/** Adds `delta` calendar months to an ISO `YYYY-MM-DD` date, clamping day to month end. */
export function addMonthsToIsoDate(isoDate: string, delta: number): string {
  const [yStr, mStr, dStr] = isoDate.split('-');
  const targetYear = Number(yStr);
  const targetMonthIndex = Number(mStr) - 1 + delta;
  const maxDay = new Date(targetYear, targetMonthIndex + 1, 0).getDate();
  const clampedDay = Math.min(Number(dStr), maxDay);
  return toIsoDate(new Date(targetYear, targetMonthIndex, clampedDay));
}

/** Formats `YYYY-MM` as `Dezembro 2026`. */
export function formatMonthLabel(monthKey: string): string {
  const [yStr, mStr] = monthKey.split('-');
  const idx = Number(mStr) - 1;
  return `${MONTHS_PT[idx] ?? mStr} ${yStr}`;
}

/** Formats `YYYY-MM` as `Dez 2026`. */
export function formatShortMonthLabel(monthKey: string): string {
  const [yStr, mStr] = monthKey.split('-');
  const idx = Number(mStr) - 1;
  return `${MONTHS_SHORT_PT[idx] ?? mStr} ${yStr}`;
}

/** Formats `YYYY-MM-DD` as `DD/MM/YYYY` (or `DD/MM/YY` when `shortYear` is true). */
export function formatShortDate(isoDate: string, shortYear = false): string {
  const [y, m, d] = isoDate.split('-');
  if (!y || !m || !d) return isoDate;
  return `${d}/${m}/${shortYear ? y.slice(-2) : y}`;
}
