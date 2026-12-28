/**
 * Pure Data Transfer Object (DTO) definitions mirroring `src-tauri/src/core`
 * and `src-tauri/src/commands/*` Serde JSON contracts.
 *
 * Notice: ZERO financial business logic lives here — only TypeScript types
 * and lightweight UI display formatters.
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
export type CardBrand = 'mastercard' | 'visa' | 'elo' | 'amex' | 'hipercard' | 'other';
export type TransactionType = 'expense' | 'income' | 'transfer' | 'cardPayment';
export type TransactionStatus = 'paid' | 'pending' | 'planned';
export type RecurrenceMode = 'single' | 'recurring' | 'installment';
export type EditScope = 'onlyThis' | 'thisAndFuture';
export type CardInvoiceStatus = 'empty' | 'open' | 'partial' | 'paid';
export type BudgetThresholdStatus = 'ok' | 'warning' | 'exceeded';

export interface FinanceAccount {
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

export interface FinanceTransaction {
  id: string;
  name: string;
  category: string;
  amountCents: number;
  date: string;
  dueDate: string;
  type: TransactionType;
  accountId: string;
  targetAccountId?: string | null;
  status: TransactionStatus;
  notes: string;
  recurrence: string;
  seriesId?: string | null;
  installmentGroupId?: string | null;
  installmentNumber: number;
  installmentCount: number;
  projected: boolean;
}

export interface FinanceBudget {
  id: string;
  category: string;
  limitCents: number;
}

export type AiProviderKind = 'openai' | 'openrouter' | 'custom';

export interface AiSettings {
  provider: AiProviderKind | string;
  endpoint: string;
  model: string;
  voiceEnabled: boolean;
}

export type FixedViewMode = 'list' | 'calendar';

export interface AppearanceSettings {
  themeMode: 'light' | 'dark';
}

export type SyncPhase = 'idle' | 'pending' | 'syncing' | 'error';

export interface SyncConflictRecord {
  id: string;
  entityType: string;
  entityId: string;
  localJson: string;
  remoteJson: string;
  createdAt: number;
}

export interface SyncStatusDto {
  connected: boolean;
  autoSync: boolean;
  accountEmail?: string | null;
  lastSyncedAt?: string | null;
  oauthConfigured: boolean;
  statusLabel: string;
  conflictCount: number;
  error?: string | null;
  /** True only when a sync pass actually merged remote updates or new conflicts. */
  dataChanged?: boolean;
}

export interface AppHydrationDto {
  displayName?: string | null;
  accounts: FinanceAccount[];
  appearance: AppearanceSettings;
  fixedViewMode: FixedViewMode;
  ai: AiSettings;
  aiHasApiKey: boolean;
  sync: SyncStatusDto;
}

export interface CashAccountOverview {
  account: FinanceAccount;
  openingBalanceCents: number;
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
  invoiceStatus: CardInvoiceStatus;
  charges: FinanceTransaction[];
  payments: FinanceTransaction[];
  cumulativeUnpaidThroughPeriodCents: number;
  availableLimitCents: number;
  usageRatio: number;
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

export interface ConcentrationBucket {
  label: string;
  count: number;
  totalCents: number;
  percent: number;
}

export interface CategoryBreakdownItem {
  category: string;
  count: number;
  totalCents: number;
  percent: number;
}

export interface SpendingConcentration {
  totalExpenseCents: number;
  buckets: ConcentrationBucket[];
  topCategories: CategoryBreakdownItem[];
}

export interface BudgetStatusItem {
  budget: FinanceBudget;
  spentCents: number;
  remainingCents: number;
  usagePercent: number;
  status: BudgetThresholdStatus;
}

export interface DashboardViewDto {
  monthKey: string;
  availableBalanceCents: number;
  monthIncomeCents: number;
  monthExpenseCents: number;
  unpaidExpenseCents: number;
  openCardsCents: number;
  cardsLimitTotalCents: number;
  netResultCents: number;
  projectedEndOfMonthCents: number;
  openingBaseCents: number;
  accountOverviews: CashAccountOverview[];
  cardSummaries: CardInvoiceSummary[];
  ledgerRows: RunningLedgerRow[];
  monthTransactions: FinanceTransaction[];
  projection4m: CashFlowProjectionRow[];
  concentration: SpendingConcentration;
  budgets: BudgetStatusItem[];
  fixedAndInstallmentRows: FinanceTransaction[];
}

export interface MonthlyRangePoint {
  monthKey: string;
  incomeCents: number;
  expenseCents: number;
  netCents: number;
}

export interface AnalyticsRangeReport {
  startMonth: string;
  endMonth: string;
  monthCount: number;
  totalIncomeCents: number;
  totalExpenseCents: number;
  netCents: number;
  fixedExpenseCents: number;
  installmentExpenseCents: number;
  variableExpenseCents: number;
  monthlySeries: MonthlyRangePoint[];
  concentration: SpendingConcentration;
  budgets: BudgetStatusItem[];
}

export interface AiChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface AiQueryResponse {
  answer: string;
  model: string;
  provider: string;
  totalTokens?: number | null;
}

export interface VoiceEntryDraft {
  transcript: string;
  name: string;
  amountCents: number;
  type: TransactionType;
  category: string;
  accountId?: string | null;
  targetAccountId?: string | null;
  date: string;
  status: TransactionStatus;
  mode: RecurrenceMode;
  installmentCount: number;
}

export type AiProposedAction =
  | {
      kind: 'createTransaction';
      name: string;
      category: string;
      amountCents: number;
      date: string;
      type: TransactionType;
      accountId?: string | null;
      accountName?: string | null;
      targetAccountId?: string | null;
      targetAccountName?: string | null;
      status: TransactionStatus;
      notes: string;
      mode: RecurrenceMode;
      installmentCount: number;
    }
  | {
      kind: 'createAccount';
      name: string;
      accountKind: AccountKind;
      openingBalanceCents: number;
    }
  | {
      kind: 'createCard';
      name: string;
      creditLimitCents: number;
      closingDay: number;
      dueDay: number;
      lastFourDigits?: string | null;
    }
  | {
      kind: 'createBudget';
      category: string;
      limitCents: number;
    };

export interface AiVoicePlanResponse {
  transcript: string;
  summary: string;
  usedAi: boolean;
  actions: AiProposedAction[];
}

export interface CreateAccountInput {
  id?: string;
  name: string;
  kind: AccountKind;
  openingBalanceCents?: number;
  creditLimitCents?: number;
  closingDay?: number;
  dueDay?: number;
  cardBrand?: CardBrand | null;
  lastFourDigits?: string | null;
}

export interface CreateTransactionInput {
  name: string;
  category: string;
  amountCents: number;
  date: string;
  dueDate?: string;
  type: TransactionType;
  accountId: string;
  targetAccountId?: string | null;
  status?: TransactionStatus;
  notes?: string;
  mode?: RecurrenceMode;
  installmentCount?: number;
}

export interface UpdateTransactionPatch {
  name?: string;
  category?: string;
  amountCents?: number;
  date?: string;
  dueDate?: string;
  accountId?: string;
  targetAccountId?: string | null;
  status?: TransactionStatus;
  notes?: string;
}

export interface PayCardInvoiceInput {
  cardId: string;
  sourceAccountId: string;
  amountCents: number;
  paymentDate: string;
  invoiceDueDate: string;
  notes?: string;
  negativeBalanceConfirmed?: boolean;
}

const MONTH_NAMES_FULL = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
];
const MONTH_NAMES_SHORT = [
  'Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez',
];

const BRL_NUMBER_FORMAT = new Intl.NumberFormat('pt-BR', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatBrl(cents: number, signed = false): string {
  const neg = cents < 0;
  const formatted = BRL_NUMBER_FORMAT.format(Math.abs(cents) / 100);
  if (neg) return `-R$ ${formatted}`;
  if (signed && cents > 0) return `+R$ ${formatted}`;
  return `R$ ${formatted}`;
}

export function formatPlainNumber(cents: number): string {
  return BRL_NUMBER_FORMAT.format(Math.abs(cents) / 100);
}

export function formatShortDate(iso: string): string {
  const [y, m, d] = iso.split('-');
  if (!y || !m || !d) return iso;
  return `${d}/${m}/${y.slice(2)}`;
}

export function formatDayMonth(iso: string): string {
  const [, m, d] = iso.split('-');
  return m && d ? `${d}/${m}` : iso;
}

export function formatMonthLabel(monthKey: string, short = false): string {
  const [yStr, mStr] = monthKey.split('-');
  const idx = Math.max(0, Math.min(11, Number(mStr) - 1));
  return `${(short ? MONTH_NAMES_SHORT : MONTH_NAMES_FULL)[idx]} ${yStr}`;
}

export function shiftMonthKey(monthKey: string, delta: number): string {
  const [yStr, mStr] = monthKey.split('-');
  const d = new Date(Number(yStr), Number(mStr) - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function currentMonthKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function todayIso(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function accountKindLabel(kind: AccountKind): string {
  if (kind === 'card') return 'Cartão de crédito';
  return CASH_ACCOUNT_KIND_OPTIONS[kind] ?? 'Conta corrente';
}
