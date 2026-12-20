import { addMonthsToIsoDate } from '../domain/money';
import {
  canonicalAccountKind,
  sanitizeLastFourDigits,
  type EditScope,
  type FinanceAccount,
  type FinanceBudget,
  type FinanceTransaction,
  type RecurrenceMode,
  type TransactionStatus,
  type TransactionType,
} from '../domain/types';
import type { DatabaseAdapter, TombstoneRecord } from '../ports/adapters';
import { tickClock } from '../sync/vector-clock';
import { resolveCardInvoiceDueDate, validateInvoicePayment } from './calculations';

export interface CreateAccountInput {
  id?: string;
  name: string;
  kind: string;
  openingBalanceCents?: number;
  creditLimitCents?: number;
  closingDay?: number;
  dueDay?: number;
  cardBrand?: FinanceAccount['cardBrand'];
  lastFourDigits?: string | null;
  cardStyle?: string | null;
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
  recurringMonthsToProject?: number;
}

/**
 * Core financial write use-cases enforcing all domain invariants, vector-clock
 * stamping, installment expansion, recurring series management, and invoice payments.
 */
export class FinanceService {
  constructor(
    private readonly db: DatabaseAdapter,
    private readonly deviceId: string,
  ) {}

  async saveAccount(input: CreateAccountInput): Promise<FinanceAccount> {
    const name = input.name.trim();
    if (!name) throw new Error('Informe o nome da conta ou cartão.');
    const kind = canonicalAccountKind(input.kind);
    const isCard = kind === 'card';
    const existing = (await this.db.listAccounts(true)).find((a) => a.id === input.id);
    const now = Date.now();
    const account: FinanceAccount = {
      id: existing?.id ?? input.id ?? `acc_${now}_${Math.random().toString(36).slice(2, 6)}`,
      name,
      kind: existing ? existing.kind : kind,
      openingBalanceCents: isCard ? 0 : Math.round(input.openingBalanceCents ?? 0),
      creditLimitCents: isCard ? Math.max(0, Math.round(input.creditLimitCents ?? 0)) : 0,
      closingDay: Math.min(28, Math.max(1, input.closingDay ?? 1)),
      dueDay: Math.min(28, Math.max(1, input.dueDay ?? 10)),
      archived: existing?.archived ?? false,
      cardBrand: isCard ? (input.cardBrand ?? existing?.cardBrand ?? null) : null,
      lastFourDigits: isCard ? sanitizeLastFourDigits(input.lastFourDigits) : null,
      cardStyle: isCard ? (input.cardStyle ?? existing?.cardStyle ?? null) : null,
      updatedAt: now,
      deletedAt: null,
      originDeviceId: this.deviceId,
      vectorClock: tickClock(existing?.vectorClock ?? {}, this.deviceId),
    };
    await this.db.upsertAccount(account);
    return account;
  }

  async deleteAccount(accountId: string): Promise<void> {
    const existing = (await this.db.listAccounts(true)).find((a) => a.id === accountId);
    const tombstone: TombstoneRecord = {
      entityType: 'account',
      entityId: accountId,
      deletedAt: Date.now(),
      originDeviceId: this.deviceId,
      vectorClock: tickClock(existing?.vectorClock ?? {}, this.deviceId),
    };
    await this.db.deleteAccount(accountId, tombstone);
  }

  async createTransactions(input: CreateTransactionInput): Promise<FinanceTransaction[]> {
    const name = input.name.trim();
    if (!name) throw new Error('Informe a descrição do lançamento.');
    if (!Number.isInteger(input.amountCents) || input.amountCents <= 0) {
      throw new Error('Informe um valor maior que zero.');
    }
    if (input.type === 'transfer' && (!input.targetAccountId || input.targetAccountId === input.accountId)) {
      throw new Error('Selecione uma conta de destino diferente da origem.');
    }

    const accounts = await this.db.listAccounts();
    const acc = accounts.find((a) => a.id === input.accountId);
    if (!acc) throw new Error('Conta ou cartão não encontrado.');

    const baseDueDate =
      input.dueDate ??
      (acc.kind === 'card'
        ? resolveCardInvoiceDueDate(input.date, acc.closingDay, acc.dueDay)
        : input.date);

    const now = Date.now();
    const mode = input.mode ?? 'single';
    const count =
      mode === 'installment'
        ? Math.min(60, Math.max(2, input.installmentCount ?? 2))
        : mode === 'recurring'
          ? Math.min(24, Math.max(1, input.recurringMonthsToProject ?? 12))
          : 1;

    const groupId = mode === 'installment' ? `inst_${now}` : null;
    const seriesId = mode === 'recurring' ? `rec_${now}` : null;
    const created: FinanceTransaction[] = [];

    for (let i = 0; i < count; i++) {
      const txDate = i === 0 ? input.date : addMonthsToIsoDate(input.date, i);
      const txDue = i === 0 ? baseDueDate : addMonthsToIsoDate(baseDueDate, i);
      created.push({
        id: `tx_${now}_${i}_${Math.random().toString(36).slice(2, 6)}`,
        name,
        category: input.category,
        amountCents: input.amountCents,
        date: txDate,
        dueDate: txDue,
        type: input.type,
        accountId: input.accountId,
        targetAccountId: input.type === 'transfer' ? (input.targetAccountId ?? null) : null,
        status: i === 0 ? (input.status ?? 'paid') : 'planned',
        notes: input.notes?.trim() ?? '',
        recurrence: mode === 'recurring' ? 'monthly' : 'none',
        seriesId,
        installmentGroupId: groupId,
        installmentNumber: mode === 'installment' ? i + 1 : 1,
        installmentCount: mode === 'installment' ? count : 1,
        updatedAt: now,
        deletedAt: null,
        originDeviceId: this.deviceId,
        vectorClock: tickClock({}, this.deviceId),
      });
    }

    await this.db.upsertTransactions(created);
    return created;
  }

  async deleteTransaction(txId: string, scope: EditScope = 'onlyThis'): Promise<void> {
    const all = await this.db.listTransactions();
    const target = all.find((t) => t.id === txId);
    if (!target) return;

    const victims =
      scope === 'thisAndFuture' && (target.seriesId || target.installmentGroupId)
        ? all.filter((t) => {
            const sameSeries =
              (target.seriesId && t.seriesId === target.seriesId) ||
              (target.installmentGroupId && t.installmentGroupId === target.installmentGroupId);
            return Boolean(sameSeries && t.dueDate >= target.dueDate);
          })
        : [target];

    const now = Date.now();
    await this.db.deleteTransactions(
      victims.map((v) => v.id),
      victims.map((v) => ({
        entityType: 'transaction',
        entityId: v.id,
        deletedAt: now,
        originDeviceId: this.deviceId,
        vectorClock: tickClock(v.vectorClock ?? {}, this.deviceId),
      })),
    );
  }

  async toggleTransactionPaid(txId: string): Promise<void> {
    const all = await this.db.listTransactions();
    const target = all.find((t) => t.id === txId);
    if (!target) return;
    await this.db.upsertTransactions([
      {
        ...target,
        status: target.status === 'paid' ? 'pending' : 'paid',
        updatedAt: Date.now(),
        originDeviceId: this.deviceId,
        vectorClock: tickClock(target.vectorClock ?? {}, this.deviceId),
      },
    ]);
  }

  async payCardInvoice(params: {
    cardId: string;
    sourceAccountId: string;
    amountCents: number;
    paymentDate: string;
    invoiceDueDate: string;
    notes?: string;
    negativeBalanceConfirmed?: boolean;
  }): Promise<FinanceTransaction> {
    const [accounts, transactions] = await Promise.all([
      this.db.listAccounts(),
      this.db.listTransactions(),
    ]);
    const card = accounts.find((a) => a.id === params.cardId && a.kind === 'card');
    const source = accounts.find((a) => a.id === params.sourceAccountId && a.kind !== 'card');
    if (!card) throw new Error('Cartão não encontrado.');

    const check = validateInvoicePayment({
      sourceAccount: source,
      amountCents: params.amountCents,
      transactions,
    });
    if (!check.isValid) throw new Error(check.error ?? 'Pagamento inválido.');
    if (check.requiresNegativeBalanceConfirmation && !params.negativeBalanceConfirmed) {
      throw new Error('NEGATIVE_BALANCE_CONFIRMATION_REQUIRED');
    }

    const now = Date.now();
    const payment: FinanceTransaction = {
      id: `pay_${now}_${Math.random().toString(36).slice(2, 6)}`,
      name: `Pagamento fatura ${card.name}`,
      category: 'Outros',
      amountCents: params.amountCents,
      date: params.paymentDate,
      dueDate: params.invoiceDueDate,
      type: 'cardPayment',
      accountId: params.sourceAccountId,
      targetAccountId: card.id,
      status: 'paid',
      notes: params.notes?.trim() ?? '',
      recurrence: 'none',
      installmentNumber: 1,
      installmentCount: 1,
      updatedAt: now,
      deletedAt: null,
      originDeviceId: this.deviceId,
      vectorClock: tickClock({}, this.deviceId),
    };
    await this.db.upsertTransactions([payment]);
    return payment;
  }

  async saveBudget(input: { id?: string; category: string; limitCents: number }): Promise<FinanceBudget> {
    if (!Number.isInteger(input.limitCents) || input.limitCents <= 0) {
      throw new Error('Informe um limite mensal maior que zero.');
    }
    const existing = (await this.db.listBudgets()).find(
      (b) => b.id === input.id || b.category === input.category,
    );
    const now = Date.now();
    const budget: FinanceBudget = {
      id: existing?.id ?? input.id ?? `bud_${now}`,
      category: input.category,
      limitCents: input.limitCents,
      updatedAt: now,
      deletedAt: null,
      originDeviceId: this.deviceId,
      vectorClock: tickClock(existing?.vectorClock ?? {}, this.deviceId),
    };
    await this.db.upsertBudget(budget);
    return budget;
  }

  async deleteBudget(budgetId: string): Promise<void> {
    const existing = (await this.db.listBudgets(true)).find((b) => b.id === budgetId);
    await this.db.deleteBudget(budgetId, {
      entityType: 'budget',
      entityId: budgetId,
      deletedAt: Date.now(),
      originDeviceId: this.deviceId,
      vectorClock: tickClock(existing?.vectorClock ?? {}, this.deviceId),
    });
  }
}
