import { addMonthsToIsoDate, addMonthsToKey, toMonthKey } from '../domain/money';
import {
  canonicalAccountKind,
  sanitizeLastFourDigits,
  type EditScope,
  type FinanceAccount,
  type FinanceBudget,
  type FinanceRecurrence,
  type FinanceTransaction,
  type RecurrenceMode,
  type TransactionStatus,
  type TransactionType,
} from '../domain/types';
import type { DatabaseAdapter, TombstoneRecord } from '../ports/adapters';
import { tickClock } from '../sync/vector-clock';
import { resolveCardInvoiceDueDate, validateInvoicePayment } from './calculations';
import type { RecurrenceTemplate } from './recurrence-projector';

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

/**
 * Core financial write use-cases enforcing all domain invariants, vector-clock
 * stamping, infinite monthly recurrence rules, installment expansion,
 * scope-aware edit/delete, and invoice payments.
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

  /**
   * Deletes an account or credit card and cleans up its forward obligations:
   * - Deletes active monthly recurrences referencing this account/card so no future virtual occurrences appear.
   * - Deletes transactions in future months (`> currentMonth`) and unpaid (`pending`/`planned`) transactions
   *   in `currentMonth`.
   * - Preserves past-month transactions (`< currentMonth`) and already-paid transactions in `currentMonth`
   *   so historical and current-month spending records remain accurate.
   */
  async deleteAccount(accountId: string, referenceMonthKey?: string): Promise<void> {
    const now = Date.now();
    const currentMonth = referenceMonthKey ?? toMonthKey(new Date());

    const [accounts, transactions, recurrences] = await Promise.all([
      this.db.listAccounts(true),
      this.db.listTransactions(true),
      this.db.listRecurrences(true),
    ]);

    const existing = accounts.find((a) => a.id === accountId);

    for (const rule of recurrences) {
      if (rule.deletedAt) continue;
      try {
        const tpl = JSON.parse(rule.transactionTemplateJson) as RecurrenceTemplate;
        if (tpl.accountId === accountId || tpl.targetAccountId === accountId) {
          await this.db.deleteRecurrence(rule.id, {
            entityType: 'recurrence',
            entityId: rule.id,
            deletedAt: now,
            originDeviceId: this.deviceId,
            vectorClock: tickClock(rule.vectorClock ?? {}, this.deviceId),
          });
        }
      } catch {
        // Ignore malformed recurrence templates.
      }
    }

    const toDelete = transactions.filter((tx) => {
      if (tx.deletedAt) return false;
      const belongs = tx.accountId === accountId || tx.targetAccountId === accountId;
      if (!belongs) return false;
      const txMonth = toMonthKey(tx.type === 'cardPayment' ? tx.date : tx.dueDate);
      if (txMonth > currentMonth) return true;
      if (txMonth === currentMonth && tx.status !== 'paid') return true;
      return false;
    });

    if (toDelete.length > 0) {
      const txTombstones: TombstoneRecord[] = toDelete.map((tx) => ({
        entityType: 'transaction',
        entityId: tx.id,
        deletedAt: now,
        originDeviceId: this.deviceId,
        vectorClock: tickClock(tx.vectorClock ?? {}, this.deviceId),
      }));
      await this.db.deleteTransactions(
        toDelete.map((t) => t.id),
        txTombstones,
      );
    }

    const tombstone: TombstoneRecord = {
      entityType: 'account',
      entityId: accountId,
      deletedAt: now,
      originDeviceId: this.deviceId,
      vectorClock: tickClock(existing?.vectorClock ?? {}, this.deviceId),
    };
    await this.db.deleteAccount(accountId, tombstone);
  }

  /**
   * Creates a single transaction, an installment group (`2..60` linked rows),
   * OR a true infinite monthly `FinanceRecurrence` rule (+ initial month row).
   */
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

    if (mode === 'recurring') {
      const ruleId = `rec_${now}_${Math.random().toString(36).slice(2, 6)}`;
      const tpl: RecurrenceTemplate = {
        name,
        category: input.category,
        amountCents: input.amountCents,
        type: input.type,
        accountId: input.accountId,
        targetAccountId: input.type === 'transfer' ? (input.targetAccountId ?? null) : null,
        notes: input.notes?.trim() ?? '',
        dayOfMonth: Number(input.date.split('-')[2] ?? 1),
        dueDayOfMonth: Number(baseDueDate.split('-')[2] ?? 1),
        excludedMonths: [],
      };
      const rule: FinanceRecurrence = {
        id: ruleId,
        transactionTemplateJson: JSON.stringify(tpl),
        frequency: 'monthly',
        status: 'active',
        startsOn: baseDueDate,
        endsOn: null,
        updatedAt: now,
        deletedAt: null,
        originDeviceId: this.deviceId,
        vectorClock: tickClock({}, this.deviceId),
      };
      await this.db.upsertRecurrence(rule);

      const firstTx: FinanceTransaction = {
        id: `tx_${now}_0_${Math.random().toString(36).slice(2, 6)}`,
        name,
        category: input.category,
        amountCents: input.amountCents,
        date: input.date,
        dueDate: baseDueDate,
        type: input.type,
        accountId: input.accountId,
        targetAccountId: input.type === 'transfer' ? (input.targetAccountId ?? null) : null,
        status: input.status ?? 'paid',
        notes: input.notes?.trim() ?? '',
        recurrence: 'monthly',
        seriesId: ruleId,
        installmentGroupId: null,
        installmentNumber: 1,
        installmentCount: 1,
        updatedAt: now,
        deletedAt: null,
        originDeviceId: this.deviceId,
        vectorClock: tickClock({}, this.deviceId),
      };
      await this.db.upsertTransactions([firstTx]);
      return [firstTx];
    }

    const count = mode === 'installment' ? Math.min(60, Math.max(2, input.installmentCount ?? 2)) : 1;
    const groupId = mode === 'installment' ? `inst_${now}` : null;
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
        recurrence: 'none',
        seriesId: null,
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

  /** Edits a transaction (or projected recurrence occurrence) respecting `onlyThis` vs `thisAndFuture`. */
  async updateTransaction(
    target: FinanceTransaction,
    patch: UpdateTransactionPatch,
    scope: EditScope = 'onlyThis',
  ): Promise<void> {
    const now = Date.now();
    const materialized: FinanceTransaction = {
      ...target,
      ...patch,
      id: target.projected ? `tx_${now}_${Math.random().toString(36).slice(2, 6)}` : target.id,
      projected: false,
      updatedAt: now,
      deletedAt: null,
      originDeviceId: this.deviceId,
      vectorClock: tickClock(target.vectorClock ?? {}, this.deviceId),
    };

    if (scope === 'onlyThis' || (!target.seriesId && !target.installmentGroupId)) {
      await this.db.upsertTransactions([materialized]);
      return;
    }

    const all = await this.db.listTransactions();
    const toUpdate: FinanceTransaction[] = [materialized];

    for (const tx of all) {
      if (tx.id === target.id) continue;
      const sameSeries =
        (target.seriesId && tx.seriesId === target.seriesId) ||
        (target.installmentGroupId && tx.installmentGroupId === target.installmentGroupId);
      if (sameSeries && tx.dueDate > target.dueDate) {
        toUpdate.push({
          ...tx,
          name: patch.name ?? tx.name,
          category: patch.category ?? tx.category,
          amountCents: patch.amountCents ?? tx.amountCents,
          accountId: patch.accountId ?? tx.accountId,
          notes: patch.notes ?? tx.notes,
          updatedAt: now,
          originDeviceId: this.deviceId,
          vectorClock: tickClock(tx.vectorClock ?? {}, this.deviceId),
        });
      }
    }
    await this.db.upsertTransactions(toUpdate);

    if (target.seriesId) {
      const rule = (await this.db.listRecurrences()).find((r) => r.id === target.seriesId);
      if (rule) {
        const tpl = JSON.parse(rule.transactionTemplateJson) as RecurrenceTemplate;
        const nextTpl: RecurrenceTemplate = {
          ...tpl,
          name: patch.name ?? tpl.name,
          category: patch.category ?? tpl.category,
          amountCents: patch.amountCents ?? tpl.amountCents,
          accountId: patch.accountId ?? tpl.accountId,
          notes: patch.notes ?? tpl.notes,
        };
        await this.db.upsertRecurrence({
          ...rule,
          transactionTemplateJson: JSON.stringify(nextTpl),
          updatedAt: now,
          originDeviceId: this.deviceId,
          vectorClock: tickClock(rule.vectorClock ?? {}, this.deviceId),
        });
      }
    }
  }

  /** Deletes a transaction or projected recurrence occurrence with scope support. */
  async deleteTransaction(target: FinanceTransaction | string, scope: EditScope = 'onlyThis'): Promise<void> {
    const all = await this.db.listTransactions();
    const tx = typeof target === 'string' ? all.find((t) => t.id === target) : target;
    if (!tx) return;

    const now = Date.now();
    const mk = toMonthKey(tx.dueDate);

    // Handle recurring series rule update (exclude single month or terminate from this month onward)
    if (tx.seriesId) {
      const rule = (await this.db.listRecurrences()).find((r) => r.id === tx.seriesId);
      if (rule) {
        if (scope === 'thisAndFuture') {
          const prevMonth = addMonthsToKey(mk, -1);
          if (prevMonth < toMonthKey(rule.startsOn)) {
            await this.db.deleteRecurrence(rule.id, {
              entityType: 'recurrence',
              entityId: rule.id,
              deletedAt: now,
              originDeviceId: this.deviceId,
              vectorClock: tickClock(rule.vectorClock ?? {}, this.deviceId),
            });
          } else {
            await this.db.upsertRecurrence({
              ...rule,
              endsOn: `${prevMonth}-28`,
              updatedAt: now,
              originDeviceId: this.deviceId,
              vectorClock: tickClock(rule.vectorClock ?? {}, this.deviceId),
            });
          }
        } else {
          const tpl = JSON.parse(rule.transactionTemplateJson) as RecurrenceTemplate;
          const excluded = Array.from(new Set([...(tpl.excludedMonths ?? []), mk]));
          await this.db.upsertRecurrence({
            ...rule,
            transactionTemplateJson: JSON.stringify({ ...tpl, excludedMonths: excluded }),
            updatedAt: now,
            originDeviceId: this.deviceId,
            vectorClock: tickClock(rule.vectorClock ?? {}, this.deviceId),
          });
        }
      }
    }

    const victims =
      scope === 'thisAndFuture' && (tx.seriesId || tx.installmentGroupId)
        ? all.filter((t) => {
            const sameSeries =
              (tx.seriesId && t.seriesId === tx.seriesId) ||
              (tx.installmentGroupId && t.installmentGroupId === tx.installmentGroupId);
            return Boolean(sameSeries && t.dueDate >= tx.dueDate);
          })
        : tx.projected
          ? []
          : [tx];

    if (victims.length > 0) {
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
  }

  /** Toggles paid/pending status; materializes projected recurring items automatically. */
  async toggleTransactionPaid(target: FinanceTransaction | string): Promise<void> {
    const all = await this.db.listTransactions();
    const tx = typeof target === 'string' ? all.find((t) => t.id === target) : target;
    if (!tx) return;
    const nextStatus: TransactionStatus = tx.status === 'paid' ? 'pending' : 'paid';
    await this.updateTransaction(tx, { status: nextStatus }, 'onlyThis');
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
