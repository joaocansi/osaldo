import crypto from 'node:crypto';
import type { Client, InValue, Row } from '@libsql/client';
import type {
  Account,
  AccountKind,
  CardBrand,
  CardStatus,
  CategoryBreakdownItem,
  CreateLocalAccountInput,
  CreateLocalCardInput,
  CreateLocalTransactionInput,
  CreditCard,
  CreditCardBill,
  DashboardSummary,
  ProviderKey,
  SourceType,
  Transaction,
  TransactionDirection,
  TransactionStatus,
  TransactionTargetType,
  UpdateLocalAccountInput,
  UpdateLocalCardInput,
} from '@/lib/types';
import { getDb } from '../db';
import { DomainError } from '../errors';

function asStr(val: unknown): string {
  return String(val ?? '');
}

function asNullableStr(val: unknown): string | null {
  return val == null ? null : String(val);
}

function asNum(val: unknown): number {
  return Number(val ?? 0);
}

function asNullableNum(val: unknown): number | null {
  return val == null ? null : Number(val);
}

function mapAccountRow(row: Row): Account {
  const sourceType = asStr(row.source_type) as SourceType;
  return {
    id: asStr(row.id),
    sourceType,
    provider: asNullableStr(row.provider) as ProviderKey | null,
    connectionId: asNullableStr(row.connection_id),
    externalId: asNullableStr(row.external_id),
    institutionName: asStr(row.institution_name),
    name: asStr(row.name),
    kind: asStr(row.kind) as AccountKind,
    currencyCode: asStr(row.currency_code || 'BRL'),
    balance: asNum(row.balance),
    maskedNumber: asNullableStr(row.masked_number),
    color: asNullableStr(row.color),
    canAddManualTransactions: sourceType === 'LOCAL',
    lastSyncedAt: asNullableStr(row.last_synced_at),
    createdAt: asStr(row.created_at),
    updatedAt: asStr(row.updated_at),
  };
}

function mapCardRow(row: Row): CreditCard {
  const sourceType = asStr(row.source_type) as SourceType;
  return {
    id: asStr(row.id),
    sourceType,
    provider: asNullableStr(row.provider) as ProviderKey | null,
    connectionId: asNullableStr(row.connection_id),
    externalId: asNullableStr(row.external_id),
    institutionName: asStr(row.institution_name),
    name: asStr(row.name),
    brand: asStr(row.brand) as CardBrand,
    level: asNullableStr(row.level),
    lastFourDigits: asNullableStr(row.last_four_digits),
    currencyCode: asStr(row.currency_code || 'BRL'),
    creditLimit: asNum(row.credit_limit),
    availableLimit: asNum(row.available_limit),
    currentBalance: asNum(row.current_balance),
    closingDay: asNullableNum(row.closing_day),
    dueDay: asNullableNum(row.due_day),
    balanceCloseDate: asNullableStr(row.balance_close_date),
    balanceDueDate: asNullableStr(row.balance_due_date),
    minimumPayment: asNullableNum(row.minimum_payment),
    status: asStr(row.status || 'ACTIVE') as CardStatus,
    canAddManualTransactions: sourceType === 'LOCAL',
    lastSyncedAt: asNullableStr(row.last_synced_at),
    createdAt: asStr(row.created_at),
    updatedAt: asStr(row.updated_at),
  };
}

function mapBillRow(row: Row): CreditCardBill {
  return {
    id: asStr(row.id),
    cardId: asStr(row.card_id),
    externalId: asNullableStr(row.external_id),
    closingDate: asNullableStr(row.closing_date),
    dueDate: asStr(row.due_date),
    totalAmount: asNum(row.total_amount),
    minimumPaymentAmount: asNullableNum(row.minimum_payment_amount),
    currencyCode: asStr(row.currency_code || 'BRL'),
    allowsInstallments: Boolean(row.allows_installments),
  };
}

function mapTransactionRow(row: Row): Transaction {
  const sourceType = asStr(row.source_type) as SourceType;
  return {
    id: asStr(row.id),
    sourceType,
    provider: asNullableStr(row.provider) as ProviderKey | null,
    externalId: asNullableStr(row.external_id),
    targetType: asStr(row.target_type) as TransactionTargetType,
    targetId: asStr(row.target_id),
    targetName: asNullableStr(row.target_name) ?? 'Conta/Cartão removido',
    institutionName: asNullableStr(row.institution_name) ?? 'Local',
    date: asStr(row.date),
    description: asStr(row.description),
    amount: asNum(row.amount),
    direction: asStr(row.direction) as TransactionDirection,
    currencyCode: asStr(row.currency_code || 'BRL'),
    category: asStr(row.category || 'Outros'),
    status: asStr(row.status || 'POSTED') as TransactionStatus,
    paymentMethod: asNullableStr(row.payment_method),
    installmentNumber: asNullableNum(row.installment_number),
    totalInstallments: asNullableNum(row.total_installments),
    billId: asNullableStr(row.bill_id),
    notes: asNullableStr(row.notes),
    isEditable: sourceType === 'LOCAL',
    createdAt: asStr(row.created_at),
  };
}

export interface TransactionFilters {
  targetType?: TransactionTargetType;
  targetId?: string;
  sourceType?: SourceType;
  direction?: TransactionDirection;
  search?: string;
  month?: string;
  from?: string;
  to?: string;
  limit?: number;
}

export class FinanceService {
  constructor(private readonly db: Client) {}

  // ==================== CONTAS ====================

  async listAccounts(): Promise<Account[]> {
    const res = await this.db.execute(
      `SELECT * FROM accounts ORDER BY source_type ASC, institution_name ASC, name ASC`
    );
    return res.rows.map(mapAccountRow);
  }

  async getAccountById(id: string): Promise<Account> {
    const res = await this.db.execute({
      sql: 'SELECT * FROM accounts WHERE id = ?',
      args: [id],
    });
    const row = res.rows[0];
    if (!row) {
      throw new DomainError(404, 'ACCOUNT_NOT_FOUND', 'Conta não encontrada.');
    }
    return mapAccountRow(row);
  }

  async createLocalAccount(input: CreateLocalAccountInput): Promise<Account> {
    const now = new Date().toISOString();
    const id = crypto.randomUUID();

    await this.db.execute({
      sql: `INSERT INTO accounts (
        id, source_type, provider, connection_id, external_id,
        institution_name, name, kind, currency_code, balance,
        masked_number, color, last_synced_at, created_at, updated_at
      ) VALUES (?, 'LOCAL', NULL, NULL, NULL, ?, ?, ?, ?, ?, NULL, ?, NULL, ?, ?)`,
      args: [
        id,
        input.institutionName?.trim() || 'Finanças Locais',
        input.name.trim(),
        input.kind,
        input.currencyCode?.trim().toUpperCase() || 'BRL',
        Number(input.initialBalance),
        input.color ?? '#2E6B51',
        now,
        now,
      ],
    });

    return this.getAccountById(id);
  }

  async updateLocalAccount(id: string, input: UpdateLocalAccountInput): Promise<Account> {
    const existing = await this.getAccountById(id);
    if (existing.sourceType !== 'LOCAL') {
      throw new DomainError(
        403,
        'PROVIDER_RESOURCE_READ_ONLY',
        'Contas sincronizadas por provedores externos são somente leitura e não podem ser editadas manualmente.'
      );
    }

    const now = new Date().toISOString();
    await this.db.execute({
      sql: `UPDATE accounts
            SET name = ?, institution_name = ?, kind = ?, balance = ?, color = ?, updated_at = ?
            WHERE id = ?`,
      args: [
        input.name?.trim() ?? existing.name,
        input.institutionName?.trim() ?? existing.institutionName,
        input.kind ?? existing.kind,
        input.balance !== undefined ? Number(input.balance) : existing.balance,
        input.color !== undefined ? input.color : existing.color,
        now,
        id,
      ],
    });

    return this.getAccountById(id);
  }

  async deleteLocalAccount(id: string): Promise<void> {
    const existing = await this.getAccountById(id);
    if (existing.sourceType !== 'LOCAL') {
      throw new DomainError(
        403,
        'PROVIDER_RESOURCE_READ_ONLY',
        'Contas de provedores externos não podem ser excluídas individualmente. Desconecte o banco na aba Conexões.'
      );
    }

    await this.db.batch(
      [
        {
          sql: `DELETE FROM transactions WHERE target_type = 'ACCOUNT' AND target_id = ?`,
          args: [id],
        },
        {
          sql: 'DELETE FROM accounts WHERE id = ?',
          args: [id],
        },
      ],
      'write'
    );
  }

  // ==================== CARTÕES ====================

  async listCards(): Promise<CreditCard[]> {
    const res = await this.db.execute(
      `SELECT * FROM credit_cards ORDER BY source_type ASC, institution_name ASC, name ASC`
    );
    return res.rows.map(mapCardRow);
  }

  async getCardById(id: string): Promise<CreditCard> {
    const res = await this.db.execute({
      sql: 'SELECT * FROM credit_cards WHERE id = ?',
      args: [id],
    });
    const row = res.rows[0];
    if (!row) {
      throw new DomainError(404, 'CARD_NOT_FOUND', 'Cartão não encontrado.');
    }
    return mapCardRow(row);
  }

  async createLocalCard(input: CreateLocalCardInput): Promise<CreditCard> {
    const now = new Date().toISOString();
    const id = crypto.randomUUID();
    const creditLimit = Math.max(0, Number(input.creditLimit));
    const currentBalance = Math.max(0, Number(input.currentBalance ?? 0));
    const availableLimit = Math.max(0, creditLimit - currentBalance);
    const digits = input.lastFourDigits?.replace(/\D/g, '').slice(-4) || null;

    await this.db.execute({
      sql: `INSERT INTO credit_cards (
        id, source_type, provider, connection_id, external_id,
        institution_name, name, brand, level, last_four_digits,
        currency_code, credit_limit, available_limit, current_balance,
        closing_day, due_day, balance_close_date, balance_due_date,
        minimum_payment, status, last_synced_at, created_at, updated_at
      ) VALUES (?, 'LOCAL', NULL, NULL, NULL, ?, ?, ?, NULL, ?, ?, ?, ?, ?, ?, ?, NULL, NULL, NULL, 'ACTIVE', NULL, ?, ?)`,
      args: [
        id,
        input.institutionName?.trim() || 'Cartão Local',
        input.name.trim(),
        input.brand,
        digits,
        input.currencyCode?.trim().toUpperCase() || 'BRL',
        creditLimit,
        availableLimit,
        currentBalance,
        input.closingDay ?? null,
        input.dueDay ?? null,
        now,
        now,
      ],
    });

    return this.getCardById(id);
  }

  async updateLocalCard(id: string, input: UpdateLocalCardInput): Promise<CreditCard> {
    const existing = await this.getCardById(id);
    if (existing.sourceType !== 'LOCAL') {
      throw new DomainError(
        403,
        'PROVIDER_RESOURCE_READ_ONLY',
        'Cartões sincronizados por provedores externos são somente leitura e não podem ser editados manualmente.'
      );
    }

    const creditLimit =
      input.creditLimit !== undefined ? Math.max(0, Number(input.creditLimit)) : existing.creditLimit;
    const availableLimit = Math.max(0, creditLimit - existing.currentBalance);
    const digits =
      input.lastFourDigits !== undefined
        ? input.lastFourDigits.replace(/\D/g, '').slice(-4) || null
        : existing.lastFourDigits;
    const now = new Date().toISOString();

    await this.db.execute({
      sql: `UPDATE credit_cards
            SET name = ?, institution_name = ?, brand = ?, last_four_digits = ?,
                credit_limit = ?, available_limit = ?, closing_day = ?, due_day = ?, updated_at = ?
            WHERE id = ?`,
      args: [
        input.name?.trim() ?? existing.name,
        input.institutionName?.trim() ?? existing.institutionName,
        input.brand ?? existing.brand,
        digits,
        creditLimit,
        availableLimit,
        input.closingDay !== undefined ? input.closingDay : existing.closingDay,
        input.dueDay !== undefined ? input.dueDay : existing.dueDay,
        now,
        id,
      ],
    });

    return this.getCardById(id);
  }

  async deleteLocalCard(id: string): Promise<void> {
    const existing = await this.getCardById(id);
    if (existing.sourceType !== 'LOCAL') {
      throw new DomainError(
        403,
        'PROVIDER_RESOURCE_READ_ONLY',
        'Cartões de provedores externos não podem ser excluídos individualmente. Desconecte o banco na aba Conexões.'
      );
    }

    await this.db.batch(
      [
        {
          sql: `DELETE FROM transactions WHERE target_type = 'CARD' AND target_id = ?`,
          args: [id],
        },
        {
          sql: 'DELETE FROM credit_cards WHERE id = ?',
          args: [id],
        },
      ],
      'write'
    );
  }

  async listBillsByCard(cardId: string): Promise<CreditCardBill[]> {
    await this.getCardById(cardId);
    const res = await this.db.execute({
      sql: 'SELECT * FROM credit_card_bills WHERE card_id = ? ORDER BY due_date DESC',
      args: [cardId],
    });
    return res.rows.map(mapBillRow);
  }

  // ==================== TRANSAÇÕES ====================

  async listTransactions(filters: TransactionFilters = {}): Promise<Transaction[]> {
    const conditions: string[] = [];
    const args: InValue[] = [];

    if (filters.targetType) {
      conditions.push('t.target_type = ?');
      args.push(filters.targetType);
    }
    if (filters.targetId) {
      conditions.push('t.target_id = ?');
      args.push(filters.targetId);
    }
    if (filters.sourceType) {
      conditions.push('t.source_type = ?');
      args.push(filters.sourceType);
    }
    if (filters.direction) {
      conditions.push('t.direction = ?');
      args.push(filters.direction);
    }
    if (filters.month && /^\d{4}-\d{2}$/.test(filters.month)) {
      conditions.push('substr(t.date, 1, 7) = ?');
      args.push(filters.month);
    }
    if (filters.from) {
      conditions.push('substr(t.date, 1, 10) >= ?');
      args.push(filters.from.slice(0, 10));
    }
    if (filters.to) {
      conditions.push('substr(t.date, 1, 10) <= ?');
      args.push(filters.to.slice(0, 10));
    }
    if (filters.search?.trim()) {
      conditions.push('(LOWER(t.description) LIKE ? OR LOWER(t.category) LIKE ?)');
      const term = `%${filters.search.trim().toLowerCase()}%`;
      args.push(term, term);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const limit = Math.min(Math.max(filters.limit ?? 500, 1), 5000);
    args.push(limit);

    const res = await this.db.execute({
      sql: `SELECT
              t.*,
              CASE
                WHEN t.target_type = 'ACCOUNT' THEN a.name
                ELSE c.name
              END AS target_name,
              CASE
                WHEN t.target_type = 'ACCOUNT' THEN a.institution_name
                ELSE c.institution_name
              END AS institution_name
            FROM transactions t
            LEFT JOIN accounts a ON t.target_type = 'ACCOUNT' AND t.target_id = a.id
            LEFT JOIN credit_cards c ON t.target_type = 'CARD' AND t.target_id = c.id
            ${whereClause}
            ORDER BY t.date DESC, t.created_at DESC
            LIMIT ?`,
      args,
    });

    return res.rows.map(mapTransactionRow);
  }

  async getTransactionById(id: string): Promise<Transaction> {
    const res = await this.db.execute({
      sql: `SELECT
              t.*,
              CASE
                WHEN t.target_type = 'ACCOUNT' THEN a.name
                ELSE c.name
              END AS target_name,
              CASE
                WHEN t.target_type = 'ACCOUNT' THEN a.institution_name
                ELSE c.institution_name
              END AS institution_name
            FROM transactions t
            LEFT JOIN accounts a ON t.target_type = 'ACCOUNT' AND t.target_id = a.id
            LEFT JOIN credit_cards c ON t.target_type = 'CARD' AND t.target_id = c.id
            WHERE t.id = ?`,
      args: [id],
    });
    const row = res.rows[0];
    if (!row) {
      throw new DomainError(404, 'TRANSACTION_NOT_FOUND', 'Transação não encontrada.');
    }
    return mapTransactionRow(row);
  }

  /**
   * Regra de negócio crítica:
   * Transações manuais só podem ser adicionadas em contas ou cartões LOCAIS (sourceType === 'LOCAL').
   * Qualquer tentativa em cartão ou conta sincronizada por provedor externo é rejeitada com HTTP 403.
   */
  async createLocalTransaction(input: CreateLocalTransactionInput): Promise<Transaction> {
    const amount = Math.abs(Number(input.amount));
    if (!Number.isFinite(amount) || amount <= 0) {
      throw new DomainError(400, 'INVALID_AMOUNT', 'O valor da transação deve ser maior que zero.');
    }

    let currencyCode = 'BRL';
    let targetCard: CreditCard | null = null;

    if (input.targetType === 'CARD') {
      const card = await this.getCardById(input.targetId);
      if (card.sourceType !== 'LOCAL') {
        throw new DomainError(
          403,
          'MANUAL_TRANSACTION_NOT_ALLOWED_ON_PROVIDER_CARD',
          'Não é permitido adicionar transações manualmente em cartões sincronizados por provedores externos. Use um cartão local para lançamentos manuais.'
        );
      }
      currencyCode = card.currencyCode;
      targetCard = card;
    } else {
      const account = await this.getAccountById(input.targetId);
      if (account.sourceType !== 'LOCAL') {
        throw new DomainError(
          403,
          'MANUAL_TRANSACTION_NOT_ALLOWED_ON_PROVIDER_ACCOUNT',
          'Não é permitido adicionar transações manualmente em contas sincronizadas por provedores externos. Use uma conta local para lançamentos manuais.'
        );
      }
      currencyCode = account.currencyCode;
    }

    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    const normalizedDate = input.date.length === 10 ? `${input.date}T12:00:00.000Z` : input.date;

    const insertTx = {
      sql: `INSERT INTO transactions (
        id, source_type, provider, external_id, target_type, target_id,
        date, description, amount, direction, currency_code, category,
        status, payment_method, installment_number, total_installments,
        bill_id, notes, created_at
      ) VALUES (?, 'LOCAL', NULL, NULL, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, ?, ?)`,
      args: [
        id,
        input.targetType,
        input.targetId,
        normalizedDate,
        input.description.trim(),
        amount,
        input.direction,
        currencyCode,
        input.category.trim() || 'Outros',
        input.status ?? 'POSTED',
        input.paymentMethod?.trim() || null,
        input.installmentNumber ?? null,
        input.totalInstallments ?? null,
        input.notes?.trim() || null,
        now,
      ] as InValue[],
    };

    if (input.targetType === 'ACCOUNT') {
      const delta = input.direction === 'INCOME' ? amount : -amount;
      await this.db.batch(
        [
          insertTx,
          {
            sql: 'UPDATE accounts SET balance = balance + ?, updated_at = ? WHERE id = ?',
            args: [delta, now, input.targetId],
          },
        ],
        'write'
      );
    } else if (targetCard) {
      const delta = input.direction === 'EXPENSE' ? amount : -amount;
      const nextBalance = Math.max(0, targetCard.currentBalance + delta);
      const nextAvailable = Math.max(0, targetCard.creditLimit - nextBalance);
      await this.db.batch(
        [
          insertTx,
          {
            sql: `UPDATE credit_cards
                  SET current_balance = ?, available_limit = ?, updated_at = ?
                  WHERE id = ?`,
            args: [nextBalance, nextAvailable, now, input.targetId],
          },
        ],
        'write'
      );
    }

    return this.getTransactionById(id);
  }

  async deleteLocalTransaction(id: string): Promise<void> {
    const tx = await this.getTransactionById(id);
    if (tx.sourceType !== 'LOCAL') {
      throw new DomainError(
        403,
        'PROVIDER_TRANSACTION_READ_ONLY',
        'Transações sincronizadas por provedores externos não podem ser excluídas manualmente.'
      );
    }

    const now = new Date().toISOString();
    if (tx.targetType === 'ACCOUNT') {
      const reverseDelta = tx.direction === 'INCOME' ? -tx.amount : tx.amount;
      await this.db.batch(
        [
          { sql: 'DELETE FROM transactions WHERE id = ?', args: [id] },
          {
            sql: 'UPDATE accounts SET balance = balance + ?, updated_at = ? WHERE id = ?',
            args: [reverseDelta, now, tx.targetId],
          },
        ],
        'write'
      );
    } else {
      const card = await this.getCardById(tx.targetId);
      const reverseDelta = tx.direction === 'EXPENSE' ? -tx.amount : tx.amount;
      const nextBalance = Math.max(0, card.currentBalance + reverseDelta);
      const nextAvailable = Math.max(0, card.creditLimit - nextBalance);
      await this.db.batch(
        [
          { sql: 'DELETE FROM transactions WHERE id = ?', args: [id] },
          {
            sql: `UPDATE credit_cards
                  SET current_balance = ?, available_limit = ?, updated_at = ?
                  WHERE id = ?`,
            args: [nextBalance, nextAvailable, now, tx.targetId],
          },
        ],
        'write'
      );
    }
  }

  // ==================== DASHBOARD ====================

  async getDashboardSummary(month?: string): Promise<DashboardSummary> {
    const [accounts, cards, connectionsRes] = await Promise.all([
      this.listAccounts(),
      this.listCards(),
      this.db.execute('SELECT COUNT(*) as count FROM provider_connections'),
    ]);

    const localAccounts = accounts.filter((a) => a.sourceType === 'LOCAL');
    const providerAccounts = accounts.filter((a) => a.sourceType === 'PROVIDER');
    const localCards = cards.filter((c) => c.sourceType === 'LOCAL');
    const providerCards = cards.filter((c) => c.sourceType === 'PROVIDER');

    const localBalance = localAccounts.reduce((acc, item) => acc + item.balance, 0);
    const providerBalance = providerAccounts.reduce((acc, item) => acc + item.balance, 0);
    const totalBalance = localBalance + providerBalance;

    const totalCardDebt = cards.reduce((acc, card) => acc + card.currentBalance, 0);
    const totalCardLimit = cards.reduce((acc, card) => acc + card.creditLimit, 0);
    const totalCardAvailableLimit = cards.reduce((acc, card) => acc + card.availableLimit, 0);

    const activeMonth = month ?? new Date().toISOString().slice(0, 7);
    const monthTransactions = await this.listTransactions({
      month: activeMonth,
      limit: 2000,
    });

    const monthlyIncome = monthTransactions
      .filter((t) => t.direction === 'INCOME')
      .reduce((acc, t) => acc + t.amount, 0);

    const monthlyExpense = monthTransactions
      .filter((t) => t.direction === 'EXPENSE')
      .reduce((acc, t) => acc + t.amount, 0);

    const categoryMap = new Map<string, { total: number; count: number }>();
    for (const tx of monthTransactions) {
      if (tx.direction !== 'EXPENSE') continue;
      const prev = categoryMap.get(tx.category) ?? { total: 0, count: 0 };
      categoryMap.set(tx.category, {
        total: prev.total + tx.amount,
        count: prev.count + 1,
      });
    }

    const topExpenseCategories: CategoryBreakdownItem[] = Array.from(categoryMap.entries())
      .map(([category, info]) => ({
        category,
        total: Number(info.total.toFixed(2)),
        percentage: monthlyExpense > 0 ? Math.round((info.total / monthlyExpense) * 100) : 0,
        count: info.count,
      }))
      .sort((a, b) => b.total - a.total)
      .slice(0, 6);

    return {
      totalBalance: Number(totalBalance.toFixed(2)),
      localBalance: Number(localBalance.toFixed(2)),
      providerBalance: Number(providerBalance.toFixed(2)),
      totalCardDebt: Number(totalCardDebt.toFixed(2)),
      totalCardLimit: Number(totalCardLimit.toFixed(2)),
      totalCardAvailableLimit: Number(totalCardAvailableLimit.toFixed(2)),
      monthlyIncome: Number(monthlyIncome.toFixed(2)),
      monthlyExpense: Number(monthlyExpense.toFixed(2)),
      monthlyNet: Number((monthlyIncome - monthlyExpense).toFixed(2)),
      accountsCount: accounts.length,
      localAccountsCount: localAccounts.length,
      providerAccountsCount: providerAccounts.length,
      cardsCount: cards.length,
      localCardsCount: localCards.length,
      providerCardsCount: providerCards.length,
      activeConnectionsCount: asNum(connectionsRes.rows[0]?.count),
      topExpenseCategories,
      recentTransactions: monthTransactions.slice(0, 10),
    };
  }

  async seedLocalDemoData(): Promise<{ created: boolean; message: string }> {
    const existingLocal = await this.db.execute(
      `SELECT COUNT(*) as count FROM accounts WHERE source_type = 'LOCAL'`
    );
    if (asNum(existingLocal.rows[0]?.count) > 0) {
      return { created: false, message: 'Você já possui contas locais cadastradas.' };
    }

    const today = new Date();
    const dateOffset = (daysAgo: number) => {
      const d = new Date(today);
      d.setDate(d.getDate() - daysAgo);
      return d.toISOString().slice(0, 10);
    };

    const wallet = await this.createLocalAccount({
      name: 'Carteira do Dia a Dia',
      institutionName: 'Dinheiro & Reservas Locais',
      kind: 'CASH',
      initialBalance: 850,
      color: '#2E6B51',
    });

    const reserve = await this.createLocalAccount({
      name: 'Reserva de Emergência',
      institutionName: 'Controle Pessoal',
      kind: 'SAVINGS',
      initialBalance: 6400,
      color: '#1F4D3A',
    });

    const localCard = await this.createLocalCard({
      name: 'Cartão Pessoal Local',
      institutionName: 'Controle Manual',
      brand: 'MASTERCARD',
      lastFourDigits: '4821',
      creditLimit: 4500,
      currentBalance: 0,
      closingDay: 22,
      dueDay: 5,
    });

    await this.createLocalTransaction({
      targetType: 'ACCOUNT',
      targetId: wallet.id,
      date: dateOffset(4),
      description: 'Honorários de consultoria',
      amount: 1450,
      direction: 'INCOME',
      category: 'Renda',
      paymentMethod: 'PIX',
    });

    await this.createLocalTransaction({
      targetType: 'ACCOUNT',
      targetId: wallet.id,
      date: dateOffset(2),
      description: 'Feira e hortifruti da semana',
      amount: 184.5,
      direction: 'EXPENSE',
      category: 'Alimentação',
      paymentMethod: 'Débito',
    });

    await this.createLocalTransaction({
      targetType: 'ACCOUNT',
      targetId: reserve.id,
      date: dateOffset(5),
      description: 'Aporte mensal na reserva',
      amount: 600,
      direction: 'INCOME',
      category: 'Investimentos',
      paymentMethod: 'Transferência',
    });

    await this.createLocalTransaction({
      targetType: 'CARD',
      targetId: localCard.id,
      date: dateOffset(3),
      description: 'Farmácia Bem-Estar',
      amount: 142.9,
      direction: 'EXPENSE',
      category: 'Saúde',
      paymentMethod: 'Crédito à vista',
    });

    await this.createLocalTransaction({
      targetType: 'CARD',
      targetId: localCard.id,
      date: dateOffset(1),
      description: 'Supermercado Central',
      amount: 389.4,
      direction: 'EXPENSE',
      category: 'Alimentação',
      paymentMethod: 'Crédito à vista',
    });

    return { created: true, message: 'Dados locais de exemplo criados com sucesso.' };
  }
}

export async function getFinanceService(): Promise<FinanceService> {
  const db = await getDb();
  return new FinanceService(db);
}
