/**
 * Typed IPC bridge invoking Rust commands in `src-tauri/src/commands/*`
 * via `@tauri-apps/api/core` inside the Tauri 2 Desktop or Android runtime.
 */
import { invoke } from '@tauri-apps/api/core';
import type {
  AiChatMessage,
  AiProviderKind,
  AiQueryResponse,
  AiVoicePlanResponse,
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

export function isTauriRuntime(): boolean {
  return typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;
}

async function callRust<T>(command: string, args?: Record<string, unknown>): Promise<T> {
  if (!isTauriRuntime()) {
    throw new Error(`Runtime Tauri indisponível para o comando "${command}".`);
  }
  return invoke<T>(command, args);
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
    voiceEnabled?: boolean,
  ) =>
    callRust<void>('update_ai_settings', {
      provider,
      endpoint,
      model,
      apiKey: apiKey ?? null,
      clearApiKey: clearApiKey ?? false,
      voiceEnabled: voiceEnabled ?? null,
    }),
  setVoiceEntryEnabled: (enabled: boolean) =>
    callRust<void>('set_voice_entry_enabled', { enabled }),
  processVoiceActions: (transcript: string) =>
    callRust<AiVoicePlanResponse>('process_voice_actions', { transcript }),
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
