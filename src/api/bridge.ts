/**
 * Typed IPC bridge invoking Rust commands in `src-tauri/src/commands/*`.
 *
 * When running inside the Tauri 2 Desktop or Android runtime, every call goes straight
 * to the Rust core via `@tauri-apps/api/core`. When running standalone in a web browser
 * during pure Vite UI previews (`pnpm dev`), a minimal in-memory preview responder keeps
 * the interface interactive without duplicating Rust business rules.
 */
import { invoke } from '@tauri-apps/api/core';
import type {
  AiChatMessage,
  AiProviderKind,
  AiQueryResponse,
  AnalyticsRangeReport,
  AppHydrationDto,
  CreateAccountInput,
  CreateTransactionInput,
  DashboardViewDto,
  EditScope,
  FinanceTransaction,
  PayCardInvoiceInput,
  SyncConflictRecord,
  SyncStatusDto,
  UpdateTransactionPatch,
  VoiceEntryDraft,
} from './types';
import { currentMonthKey, shiftMonthKey, todayIso } from './types';

export function isTauriRuntime(): boolean {
  return typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;
}

async function callRust<T>(command: string, args?: Record<string, unknown>): Promise<T> {
  if (isTauriRuntime()) {
    return invoke<T>(command, args);
  }
  return browserPreviewFallback<T>(command, args);
}

export const saldoApi = {
  hydrateApp: () => callRust<AppHydrationDto>('hydrate_app'),
  getDashboardView: (monthKey: string, selectedAccountId?: string | null) =>
    callRust<DashboardViewDto>('get_dashboard_view', {
      monthKey,
      selectedAccountId: selectedAccountId ?? null,
    }),
  getAnalyticsRange: (startMonth: string, endMonth: string) =>
    callRust<AnalyticsRangeReport>('get_analytics_range', { startMonth, endMonth }),
  exportCsv: (monthKey: string) => callRust<string>('export_csv', { monthKey }),

  saveAccount: (input: CreateAccountInput) => callRust('save_account', { input }),
  deleteAccount: (accountId: string, referenceMonthKey?: string) =>
    callRust<void>('delete_account', { accountId, referenceMonthKey: referenceMonthKey ?? null }),

  createTransaction: (input: CreateTransactionInput) =>
    callRust<FinanceTransaction[]>('create_transaction', { input }),
  updateTransaction: (target: FinanceTransaction, patch: UpdateTransactionPatch, scope: EditScope) =>
    callRust<void>('update_transaction', { target, patch, scope }),
  deleteTransaction: (target: FinanceTransaction, scope: EditScope) =>
    callRust<void>('delete_transaction', { target, scope }),
  toggleTransactionPaid: (target: FinanceTransaction) =>
    callRust<void>('toggle_transaction_paid', { target }),
  payCardInvoice: (input: PayCardInvoiceInput) =>
    callRust<FinanceTransaction>('pay_card_invoice', { input }),
  parseVoiceEntry: (transcript: string) =>
    callRust<VoiceEntryDraft>('parse_voice_entry', { transcript }),

  saveBudget: (category: string, limitCents: number, id?: string) =>
    callRust('save_budget', { id: id ?? null, category, limitCents }),
  deleteBudget: (budgetId: string) => callRust<void>('delete_budget', { budgetId }),

  saveDisplayName: (name: string) => callRust<void>('save_display_name', { name }),
  updateTheme: (themeMode: 'light' | 'dark') => callRust<void>('update_theme', { themeMode }),
  updateFixedViewMode: (viewMode: 'list' | 'calendar') =>
    callRust<void>('update_fixed_view_mode', { viewMode }),
  updateAiSettings: (
    provider: AiProviderKind,
    endpoint: string,
    model: string,
    apiKey?: string,
    clearApiKey?: boolean,
  ) =>
    callRust<void>('update_ai_settings', {
      provider,
      endpoint,
      model,
      apiKey: apiKey ?? null,
      clearApiKey: clearApiKey ?? false,
    }),
  factoryReset: () => callRust<void>('factory_reset'),
  askAiAssistant: (messages: AiChatMessage[], monthKey: string) =>
    callRust<AiQueryResponse>('ask_ai_assistant', { messages, monthKey }),

  getSyncStatus: () => callRust<SyncStatusDto>('get_sync_status'),
  setAutoSync: (enabled: boolean) => callRust<SyncStatusDto>('set_auto_sync', { enabled }),
  connectGoogleDrive: (passphrase: string, allowAccountChange = false) =>
    callRust<SyncStatusDto>('connect_google_drive', { passphrase, allowAccountChange }),
  completeOAuthCallback: (callbackUrl: string) =>
    callRust<void>('complete_oauth_callback', { callbackUrl }),
  cancelGoogleDriveConnect: () => callRust<void>('cancel_google_drive_connect'),
  syncNow: () => callRust<SyncStatusDto>('sync_now'),
  listSyncConflicts: () => callRust<SyncConflictRecord[]>('list_sync_conflicts'),
  resolveSyncConflict: (conflictId: string, useRemote: boolean) =>
    callRust<SyncStatusDto>('resolve_sync_conflict', { conflictId, useRemote }),
  disconnectGoogleDrive: () => callRust<SyncStatusDto>('disconnect_google_drive'),
};

// -----------------------------------------------------------------------------
// Lightweight preview-only fixture when inspecting UI in plain Vite browser.
// All real execution & persistence runs inside `src-tauri/src/core` via Tauri 2.
// -----------------------------------------------------------------------------
let previewTheme: 'light' | 'dark' = 'light';
let previewFixedViewMode: 'list' | 'calendar' = 'list';
let previewName = 'João';
let previewAi = { provider: 'openai', endpoint: 'https://api.openai.com/v1', model: 'gpt-4.1-mini', voiceEnabled: true };

function buildPreviewFixture(monthKey: string): DashboardViewDto {
  const mk = monthKey || currentMonthKey();
  const itau = { id: 'acc_itau', name: 'Itaú', kind: 'account' as const, openingBalanceCents: 485000, creditLimitCents: 0, closingDay: 1, dueDay: 10, archived: false };
  const nubank = { id: 'acc_nubank', name: 'Nubank', kind: 'digital' as const, openingBalanceCents: 215000, creditLimitCents: 0, closingDay: 1, dueDay: 10, archived: false };
  const carteira = { id: 'acc_cash', name: 'Carteira', kind: 'cash' as const, openingBalanceCents: 35000, creditLimitCents: 0, closingDay: 1, dueDay: 10, archived: false };
  const black = { id: 'card_black', name: 'Itaú Black', kind: 'card' as const, openingBalanceCents: 0, creditLimitCents: 1500000, closingDay: 25, dueDay: 5, archived: false, lastFourDigits: '4821', cardBrand: 'mastercard' as const };
  const ultra = { id: 'card_ultra', name: 'Nubank Ultravioleta', kind: 'card' as const, openingBalanceCents: 0, creditLimitCents: 800000, closingDay: 18, dueDay: 25, archived: false, lastFourDigits: '9012', cardBrand: 'mastercard' as const };

  const txs: FinanceTransaction[] = [
    { id: 't1', name: 'Salário Mensal', category: 'Salário', amountCents: 950000, date: `${mk}-05`, dueDate: `${mk}-05`, type: 'income', accountId: itau.id, status: 'paid', notes: '', recurrence: 'monthly', seriesId: 'r1', installmentNumber: 1, installmentCount: 1, projected: false },
    { id: 't2', name: 'Supermercado Pão de Açúcar', category: 'Alimentação', amountCents: 64590, date: `${mk}-08`, dueDate: `${mk}-08`, type: 'expense', accountId: black.id, status: 'pending', notes: '', recurrence: 'none', installmentNumber: 1, installmentCount: 1, projected: false },
    { id: 't3', name: 'Aluguel Apartamento', category: 'Moradia', amountCents: 240000, date: `${mk}-10`, dueDate: `${mk}-10`, type: 'expense', accountId: itau.id, status: 'pending', notes: '', recurrence: 'monthly', seriesId: 'r2', installmentNumber: 1, installmentCount: 1, projected: false },
    { id: 't4', name: 'MacBook Air', category: 'Compras', amountCents: 85000, date: `${mk}-12`, dueDate: `${mk}-12`, type: 'expense', accountId: black.id, status: 'pending', notes: '', recurrence: 'none', installmentGroupId: 'i1', installmentNumber: 3, installmentCount: 10, projected: false },
    { id: 't5', name: 'Uber Aeroporto', category: 'Transporte', amountCents: 7850, date: `${mk}-14`, dueDate: `${mk}-14`, type: 'expense', accountId: nubank.id, status: 'paid', notes: '', recurrence: 'none', installmentNumber: 1, installmentCount: 1, projected: false },
    { id: 't6', name: 'Internet Fibra', category: 'Assinaturas', amountCents: 14990, date: `${mk}-20`, dueDate: `${mk}-20`, type: 'expense', accountId: nubank.id, status: 'pending', notes: '', recurrence: 'monthly', seriesId: 'r3', installmentNumber: 1, installmentCount: 1, projected: false },
  ];

  const payUltra: FinanceTransaction = {
    id: 'p1', name: 'Pagamento fatura Nubank Ultravioleta', category: 'Outros', amountCents: 60000,
    date: `${mk}-06`, dueDate: `${mk}-25`, type: 'cardPayment', accountId: itau.id, targetAccountId: ultra.id,
    status: 'paid', notes: 'Pagamento parcial', recurrence: 'none', installmentNumber: 1, installmentCount: 1, projected: false,
  };

  let run = 735000;
  const ledgerRows = txs.map((tx) => {
    run += tx.type === 'income' ? tx.amountCents : -tx.amountCents;
    return { tx, runningBalanceCents: run };
  });

  return {
    monthKey: mk,
    availableBalanceCents: 1677150,
    monthIncomeCents: 950000,
    monthExpenseCents: 412430,
    unpaidExpenseCents: 254990,
    openCardsCents: 191590,
    cardsLimitTotalCents: 2300000,
    netResultCents: 537570,
    projectedEndOfMonthCents: 1272570,
    openingBaseCents: 735000,
    accountOverviews: [
      { account: itau, openingBalanceCents: 485000, currentBalanceCents: 1435000, monthIncomeCents: 950000, monthExpenseCents: 240000, monthNetDeltaCents: 710000, plannedInflowCents: 0, plannedOutflowCents: 240000, projectedBalanceCents: 1195000 },
      { account: nubank, openingBalanceCents: 215000, currentBalanceCents: 207150, monthIncomeCents: 0, monthExpenseCents: 22840, monthNetDeltaCents: -22840, plannedInflowCents: 0, plannedOutflowCents: 14990, projectedBalanceCents: 192160 },
      { account: carteira, openingBalanceCents: 35000, currentBalanceCents: 35000, monthIncomeCents: 0, monthExpenseCents: 0, monthNetDeltaCents: 0, plannedInflowCents: 0, plannedOutflowCents: 0, projectedBalanceCents: 35000 },
    ],
    cardSummaries: [
      { card: black, period: mk, totalChargesCents: 149590, paidCents: 0, remainingCents: 149590, invoiceStatus: 'open', charges: [txs[1], txs[3]], payments: [], cumulativeUnpaidThroughPeriodCents: 149590, availableLimitCents: 1350410, usageRatio: 0.1 },
      { card: ultra, period: mk, totalChargesCents: 102000, paidCents: 60000, remainingCents: 42000, invoiceStatus: 'partial', charges: [], payments: [payUltra], cumulativeUnpaidThroughPeriodCents: 42000, availableLimitCents: 758000, usageRatio: 0.0525 },
    ],
    ledgerRows,
    monthTransactions: [...txs, payUltra],
    projection4m: [
      { monthKey: mk, incomeCents: 950000, expenseCents: 412430, fixedCents: 339990, netCents: 537570, endBalanceCents: 1272570 },
      { monthKey: shiftMonthKey(mk, 1), incomeCents: 950000, expenseCents: 339990, fixedCents: 339990, netCents: 610010, endBalanceCents: 1882580 },
      { monthKey: shiftMonthKey(mk, 2), incomeCents: 950000, expenseCents: 339990, fixedCents: 339990, netCents: 610010, endBalanceCents: 2492590 },
      { monthKey: shiftMonthKey(mk, 3), incomeCents: 950000, expenseCents: 339990, fixedCents: 339990, netCents: 610010, endBalanceCents: 3102600 },
    ],
    concentration: {
      totalExpenseCents: 412430,
      buckets: [
        { label: 'Início do mês (dias 1–10)', count: 2, totalCents: 304590, percent: 73.9 },
        { label: 'Meio do mês (dias 11–20)', count: 3, totalCents: 107840, percent: 26.1 },
        { label: 'Final do mês (dias 21–31)', count: 0, totalCents: 0, percent: 0 },
      ],
      topCategories: [
        { category: 'Moradia', count: 1, totalCents: 240000, percent: 58.2 },
        { category: 'Compras', count: 1, totalCents: 85000, percent: 20.6 },
        { category: 'Alimentação', count: 1, totalCents: 64590, percent: 15.7 },
      ],
    },
    budgets: [
      { budget: { id: 'b1', category: 'Moradia', limitCents: 250000 }, spentCents: 240000, remainingCents: 10000, usagePercent: 96, status: 'warning' },
      { budget: { id: 'b2', category: 'Alimentação', limitCents: 120000 }, spentCents: 64590, remainingCents: 55410, usagePercent: 54, status: 'ok' },
      { budget: { id: 'b3', category: 'Compras', limitCents: 80000 }, spentCents: 85000, remainingCents: -5000, usagePercent: 106, status: 'exceeded' },
    ],
    fixedAndInstallmentRows: [txs[0], txs[2], txs[3], txs[5]],
  };
}

function browserPreviewFallback<T>(command: string, args?: Record<string, unknown>): T {
  const mk = (args?.monthKey as string) || currentMonthKey();
  const dash = buildPreviewFixture(mk);
  switch (command) {
    case 'hydrate_app':
      return {
        displayName: previewName,
        accounts: [...dash.accountOverviews.map((a) => a.account), ...dash.cardSummaries.map((c) => c.card)],
        appearance: { themeMode: previewTheme },
        fixedViewMode: previewFixedViewMode,
        ai: previewAi,
        aiHasApiKey: false,
        sync: { connected: false, autoSync: true, accountEmail: null, lastSyncedAt: null, oauthConfigured: false, statusLabel: 'Local', conflictCount: 0, error: null, dataChanged: false },
      } as T;
    case 'get_dashboard_view':
      return dash as T;
    case 'get_analytics_range': {
      const start = (args?.startMonth as string) || shiftMonthKey(mk, -2);
      const end = (args?.endMonth as string) || mk;
      const mCount = start === end ? 1 : 3;
      return {
        startMonth: start,
        endMonth: end,
        monthCount: mCount,
        totalIncomeCents: 950000 * mCount,
        totalExpenseCents: 412430 * mCount,
        netCents: 537570 * mCount,
        fixedExpenseCents: 254990 * mCount,
        installmentExpenseCents: 85000 * mCount,
        variableExpenseCents: 72440 * mCount,
        monthlySeries: Array.from({ length: mCount }, (_, i) => ({
          monthKey: shiftMonthKey(end, -(mCount - 1 - i)),
          incomeCents: 950000,
          expenseCents: 412430,
          netCents: 537570,
        })),
        concentration: dash.concentration,
        budgets: dash.budgets,
      } as T;
    }
    case 'parse_voice_entry': {
      const text = String(args?.transcript ?? '');
      return {
        transcript: text,
        name: text || 'Lançamento por voz',
        amountCents: 8550,
        type: 'expense',
        category: 'Alimentação',
        accountId: 'card_black',
        targetAccountId: null,
        date: todayIso(),
        status: 'paid',
        mode: 'single',
        installmentCount: 1,
      } as T;
    }
    case 'ask_ai_assistant':
      return {
        answer:
          'Modo de visualização sem runtime Tauri: execute via `pnpm tauri:dev` e configure sua chave em Configurações → Provedor de Consultas / IA (OpenAI, OpenRouter ou Customizado).',
        model: previewAi.model,
        provider: previewAi.provider,
        totalTokens: null,
      } as T;
    case 'update_theme':
      previewTheme = args?.themeMode === 'dark' ? 'dark' : 'light';
      return undefined as T;
    case 'update_fixed_view_mode':
      previewFixedViewMode = args?.viewMode === 'calendar' ? 'calendar' : 'list';
      return undefined as T;
    case 'save_display_name':
      previewName = String(args?.name ?? previewName);
      return undefined as T;
    case 'update_ai_settings':
      previewAi = {
        ...previewAi,
        provider: String(args?.provider ?? previewAi.provider),
        endpoint: String(args?.endpoint ?? previewAi.endpoint),
        model: String(args?.model ?? previewAi.model),
      };
      return undefined as T;
    case 'list_sync_conflicts':
      return [] as T;
    default:
      return undefined as T;
  }
}
