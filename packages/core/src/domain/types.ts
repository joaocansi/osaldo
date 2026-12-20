/**
 * Core domain entities, canonical constants, and normalization helpers for Saldo.
 * All monetary amounts are stored in integer cents to avoid floating-point drift.
 */

export const FINANCE_CATEGORIES = [
  'Alimentação',
  'Moradia',
  'Transporte',
  'Lazer',
  'Saúde',
  'Educação',
  'Assinaturas',
  'Compras',
  'Salário',
  'Outros',
] as const;

export type FinanceCategory = (typeof FINANCE_CATEGORIES)[number];

export const CASH_ACCOUNT_KIND_OPTIONS = {
  account: 'Conta corrente',
  digital: 'Conta digital',
  savings: 'Poupança / Reserva',
  investment: 'Investimentos',
  cash: 'Carteira / Dinheiro',
  benefit: 'Benefícios',
} as const;

export type CashAccountKind = keyof typeof CASH_ACCOUNT_KIND_OPTIONS;
export type AccountKind = CashAccountKind | 'card';

export const CARD_BRAND_OPTIONS = {
  mastercard: 'Mastercard',
  visa: 'Visa',
  elo: 'Elo',
  amex: 'American Express',
  hipercard: 'Hipercard',
  other: 'Outra',
} as const;

export type CardBrand = keyof typeof CARD_BRAND_OPTIONS;
export type TransactionType = 'expense' | 'income' | 'transfer' | 'cardPayment';
export type TransactionStatus = 'paid' | 'pending' | 'planned';
export type RecurrenceMode = 'single' | 'recurring' | 'installment';
export type EditScope = 'onlyThis' | 'thisAndFuture';

/** Sync metadata attached to every replicable entity. */
export interface SyncEnvelopeMeta {
  updatedAt: number;
  deletedAt: number | null;
  originDeviceId: string;
  vectorClock: Record<string, number>;
}

/** Represents a cash account or credit card. */
export interface FinanceAccount extends Partial<SyncEnvelopeMeta> {
  id: string;
  name: string;
  kind: AccountKind;
  openingBalanceCents: number;
  creditLimitCents: number;
  closingDay: number;
  dueDay: number;
  archived: boolean;
  cardBrand?: CardBrand | null;
  lastFourDigits?: string | null;
  cardStyle?: string | null;
}

/** Represents an income, expense, transfer, or credit card invoice payment. */
export interface FinanceTransaction extends Partial<SyncEnvelopeMeta> {
  id: string;
  name: string;
  category: string;
  amountCents: number;
  /** ISO date string (YYYY-MM-DD) for purchase/entry date. */
  date: string;
  /** ISO date string (YYYY-MM-DD) for settlement or invoice due date. */
  dueDate: string;
  type: TransactionType;
  accountId: string;
  targetAccountId?: string | null;
  status: TransactionStatus;
  notes: string;
  recurrence: 'none' | 'monthly';
  seriesId?: string | null;
  installmentGroupId?: string | null;
  installmentNumber: number;
  installmentCount: number;
  projected?: boolean;
}

/** Monthly spending ceiling for a single category. */
export interface FinanceBudget extends Partial<SyncEnvelopeMeta> {
  id: string;
  category: string;
  limitCents: number;
}

/** Rule that generates recurring monthly transactions. */
export interface FinanceRecurrence extends Partial<SyncEnvelopeMeta> {
  id: string;
  transactionTemplateJson: string;
  frequency: 'monthly';
  status: 'active' | 'paused' | 'ended';
  startsOn: string;
  endsOn?: string | null;
}

/** AI provider and voice/quick-entry preferences (API key lives in SecretStore). */
export interface AISettings {
  provider: 'openai' | 'openrouter' | 'custom';
  endpoint: string;
  model: string;
  quickEntryMode: 'manual' | 'ai';
  longPressSwitchesQuickEntry: boolean;
  voiceEnabled: boolean;
}

/** Google Drive E2EE sync preferences. */
export interface SyncSettings {
  enabled: boolean;
  autoSync: boolean;
  accountEmail?: string | null;
}

/** Independent desktop and mobile shell preferences. */
export interface AppearanceSettings {
  desktopUiStyle: 'classic' | 'modern';
  mobileUiStyle: 'classic' | 'modern';
  themeMode: 'light' | 'dark';
}

export const DEFAULT_AI_SETTINGS: AISettings = {
  provider: 'openai',
  endpoint: 'https://api.openai.com/v1',
  model: 'gpt-4.1-mini',
  quickEntryMode: 'manual',
  longPressSwitchesQuickEntry: true,
  voiceEnabled: true,
};

export const DEFAULT_APPEARANCE_SETTINGS: AppearanceSettings = {
  desktopUiStyle: 'classic',
  mobileUiStyle: 'classic',
  themeMode: 'light',
};

/** Normalizes PT-BR and EN aliases to a canonical [AccountKind]. */
export function canonicalAccountKind(raw: string): AccountKind {
  const n = raw
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[\s_-]+/g, ' ');
  if (['card', 'credit card', 'creditcard', 'cartao', 'cartao de credito'].includes(n)) {
    return 'card';
  }
  if (['cash', 'wallet', 'carteira', 'dinheiro', 'especie'].includes(n)) return 'cash';
  if (['digital', 'conta digital', 'banco digital'].includes(n)) return 'digital';
  if (['savings', 'saving', 'poupanca', 'reserva', 'cdi', 'caixinha'].includes(n)) {
    return 'savings';
  }
  if (['investment', 'investments', 'investimento', 'investimentos', 'corretora'].includes(n)) {
    return 'investment';
  }
  if (['benefit', 'benefits', 'beneficio', 'beneficios', 'vr', 'va', 'vale'].includes(n)) {
    return 'benefit';
  }
  return 'account';
}

/** Human-readable Portuguese label for any [AccountKind]. */
export function accountKindLabel(kind: AccountKind): string {
  if (kind === 'card') return 'Cartão de crédito';
  return CASH_ACCOUNT_KIND_OPTIONS[kind] ?? 'Conta corrente';
}

/** Keeps at most the last 4 numeric digits of a card number. */
export function sanitizeLastFourDigits(raw?: string | null): string | null {
  if (!raw) return null;
  const digits = raw.replace(/\D/g, '');
  if (!digits) return null;
  return digits.length > 4 ? digits.slice(-4) : digits;
}
