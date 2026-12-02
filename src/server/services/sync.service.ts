import crypto from 'node:crypto';
import type { Client, InStatement, InValue, Row } from '@libsql/client';
import type {
  ConnectionStatus,
  ConnectSession,
  ProviderConnection,
  ProviderKey,
  SyncResult,
} from '@/lib/types';
import { getDb } from '../db';
import { DomainError } from '../errors';
import { getProviderRegistry, type ProviderRegistry } from '../providers/registry';
import type { NormalizedTransaction } from '../providers/types';

function mapConnectionRow(row: Row): ProviderConnection {
  return {
    id: String(row.id),
    provider: String(row.provider) as ProviderKey,
    externalConnectionId: String(row.external_connection_id),
    institutionName: String(row.institution_name),
    institutionLogoUrl: row.institution_logo_url == null ? null : String(row.institution_logo_url),
    status: String(row.status) as ConnectionStatus,
    rawStatus: row.raw_status == null ? null : String(row.raw_status),
    errorMessage: row.error_message == null ? null : String(row.error_message),
    accountsCount: Number(row.accounts_count ?? 0),
    cardsCount: Number(row.cards_count ?? 0),
    lastSyncedAt: row.last_synced_at == null ? null : String(row.last_synced_at),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

export class ProviderSyncService {
  constructor(
    private readonly db: Client,
    private readonly registry: ProviderRegistry
  ) {}

  async listConnections(): Promise<ProviderConnection[]> {
    const res = await this.db.execute(
      `SELECT
         c.*,
         (SELECT COUNT(*) FROM accounts a WHERE a.connection_id = c.id) AS accounts_count,
         (SELECT COUNT(*) FROM credit_cards cc WHERE cc.connection_id = c.id) AS cards_count
       FROM provider_connections c
       ORDER BY c.created_at DESC`
    );
    return res.rows.map(mapConnectionRow);
  }

  async getConnectionById(id: string): Promise<ProviderConnection> {
    const res = await this.db.execute({
      sql: `SELECT
              c.*,
              (SELECT COUNT(*) FROM accounts a WHERE a.connection_id = c.id) AS accounts_count,
              (SELECT COUNT(*) FROM credit_cards cc WHERE cc.connection_id = c.id) AS cards_count
            FROM provider_connections c
            WHERE c.id = ?`,
      args: [id],
    });
    const row = res.rows[0];
    if (!row) {
      throw new DomainError(404, 'CONNECTION_NOT_FOUND', 'Conexão bancária não encontrada.');
    }
    return mapConnectionRow(row);
  }

  async createConnectSession(
    providerKey: ProviderKey,
    options?: { connectionId?: string; clientUserId?: string }
  ): Promise<ConnectSession> {
    const adapter = this.registry.get(providerKey);
    let externalConnectionId: string | undefined;

    if (options?.connectionId) {
      const existing = await this.getConnectionById(options.connectionId);
      externalConnectionId = existing.externalConnectionId;
    }

    return adapter.createConnectSession({
      clientUserId: options?.clientUserId,
      externalConnectionId,
    });
  }

  async registerAndSyncConnection(
    providerKey: ProviderKey,
    externalConnectionId: string
  ): Promise<SyncResult> {
    const adapter = this.registry.get(providerKey);
    const cleanedExternalId = externalConnectionId.trim();

    if (!cleanedExternalId) {
      throw new DomainError(
        400,
        'INVALID_EXTERNAL_CONNECTION_ID',
        'Informe o identificador da conexão (Item ID) para sincronizar.'
      );
    }

    const remoteConnection = await adapter.getConnection(cleanedExternalId);
    const now = new Date().toISOString();

    const existingRes = await this.db.execute({
      sql: `SELECT id FROM provider_connections WHERE provider = ? AND external_connection_id = ?`,
      args: [providerKey, cleanedExternalId],
    });
    const existingId = existingRes.rows[0]?.id ? String(existingRes.rows[0].id) : null;
    const connectionId = existingId ?? crypto.randomUUID();

    if (existingId) {
      await this.db.execute({
        sql: `UPDATE provider_connections
              SET institution_name = ?, institution_logo_url = ?, status = ?,
                  raw_status = ?, error_message = ?, updated_at = ?
              WHERE id = ?`,
        args: [
          remoteConnection.institutionName,
          remoteConnection.institutionLogoUrl,
          remoteConnection.status,
          remoteConnection.rawStatus,
          remoteConnection.errorMessage,
          now,
          connectionId,
        ],
      });
    } else {
      await this.db.execute({
        sql: `INSERT INTO provider_connections (
          id, provider, external_connection_id, institution_name,
          institution_logo_url, status, raw_status, error_message,
          last_synced_at, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, NULL, ?, ?)`,
        args: [
          connectionId,
          providerKey,
          cleanedExternalId,
          remoteConnection.institutionName,
          remoteConnection.institutionLogoUrl,
          remoteConnection.status,
          remoteConnection.rawStatus,
          remoteConnection.errorMessage,
          now,
          now,
        ],
      });
    }

    return this.syncConnection(connectionId, false);
  }

  async syncConnection(connectionId: string, triggerRemoteRefresh = false): Promise<SyncResult> {
    const connection = await this.getConnectionById(connectionId);
    const adapter = this.registry.get(connection.provider);
    const warnings: string[] = [];

    let remoteConnection = await adapter.getConnection(connection.externalConnectionId);

    if (triggerRemoteRefresh && adapter.triggerRefresh && remoteConnection.status !== 'SYNCING') {
      try {
        remoteConnection = await adapter.triggerRefresh(connection.externalConnectionId);
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Não foi possível solicitar atualização remota.';
        warnings.push(message);
      }
    }

    const { accounts, cards } = await adapter.fetchAccountsAndCards(
      connection.externalConnectionId,
      remoteConnection.institutionName
    );

    const now = new Date().toISOString();
    let accountsSynced = 0;
    let cardsSynced = 0;
    let billsSynced = 0;
    let transactionsSynced = 0;

    // 1. Upsert contas
    const accountIdMap = new Map<string, string>();
    for (const acc of accounts) {
      const existingRes = await this.db.execute({
        sql: 'SELECT id FROM accounts WHERE provider = ? AND external_id = ?',
        args: [connection.provider, acc.externalId],
      });
      const existingId = existingRes.rows[0]?.id ? String(existingRes.rows[0].id) : null;
      const localId = existingId ?? crypto.randomUUID();

      if (existingId) {
        await this.db.execute({
          sql: `UPDATE accounts
                SET connection_id = ?, institution_name = ?, name = ?, kind = ?,
                    currency_code = ?, balance = ?, masked_number = ?,
                    last_synced_at = ?, updated_at = ?
                WHERE id = ?`,
          args: [
            connectionId,
            acc.institutionName,
            acc.name,
            acc.kind,
            acc.currencyCode,
            acc.balance,
            acc.maskedNumber,
            now,
            now,
            localId,
          ],
        });
      } else {
        await this.db.execute({
          sql: `INSERT INTO accounts (
            id, source_type, provider, connection_id, external_id,
            institution_name, name, kind, currency_code, balance,
            masked_number, color, last_synced_at, created_at, updated_at
          ) VALUES (?, 'PROVIDER', ?, ?, ?, ?, ?, ?, ?, ?, ?, '#1F4D3A', ?, ?, ?)`,
          args: [
            localId,
            connection.provider,
            connectionId,
            acc.externalId,
            acc.institutionName,
            acc.name,
            acc.kind,
            acc.currencyCode,
            acc.balance,
            acc.maskedNumber,
            now,
            now,
            now,
          ],
        });
      }
      accountIdMap.set(acc.externalId, localId);
      accountsSynced += 1;
    }

    // 2. Upsert cartões
    const cardIdMap = new Map<string, string>();
    for (const card of cards) {
      const existingRes = await this.db.execute({
        sql: 'SELECT id FROM credit_cards WHERE provider = ? AND external_id = ?',
        args: [connection.provider, card.externalId],
      });
      const existingId = existingRes.rows[0]?.id ? String(existingRes.rows[0].id) : null;
      const localId = existingId ?? crypto.randomUUID();

      if (existingId) {
        await this.db.execute({
          sql: `UPDATE credit_cards
                SET connection_id = ?, institution_name = ?, name = ?, brand = ?, level = ?,
                    last_four_digits = ?, currency_code = ?, credit_limit = ?, available_limit = ?,
                    current_balance = ?, balance_close_date = ?, balance_due_date = ?,
                    minimum_payment = ?, status = ?, last_synced_at = ?, updated_at = ?
                WHERE id = ?`,
          args: [
            connectionId,
            card.institutionName,
            card.name,
            card.brand,
            card.level,
            card.lastFourDigits,
            card.currencyCode,
            card.creditLimit,
            card.availableLimit,
            card.currentBalance,
            card.balanceCloseDate,
            card.balanceDueDate,
            card.minimumPayment,
            card.status,
            now,
            now,
            localId,
          ],
        });
      } else {
        await this.db.execute({
          sql: `INSERT INTO credit_cards (
            id, source_type, provider, connection_id, external_id,
            institution_name, name, brand, level, last_four_digits,
            currency_code, credit_limit, available_limit, current_balance,
            closing_day, due_day, balance_close_date, balance_due_date,
            minimum_payment, status, last_synced_at, created_at, updated_at
          ) VALUES (?, 'PROVIDER', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, NULL, ?, ?, ?, ?, ?, ?, ?)`,
          args: [
            localId,
            connection.provider,
            connectionId,
            card.externalId,
            card.institutionName,
            card.name,
            card.brand,
            card.level,
            card.lastFourDigits,
            card.currencyCode,
            card.creditLimit,
            card.availableLimit,
            card.currentBalance,
            card.balanceCloseDate,
            card.balanceDueDate,
            card.minimumPayment,
            card.status,
            now,
            now,
            now,
          ],
        });
      }
      cardIdMap.set(card.externalId, localId);
      cardsSynced += 1;
    }

    // 3. Transações das contas
    for (const [externalAccountId, localAccountId] of accountIdMap.entries()) {
      try {
        const txs = await adapter.fetchTransactions(externalAccountId);
        transactionsSynced += await this.upsertProviderTransactions(
          connection.provider,
          'ACCOUNT',
          localAccountId,
          txs
        );
      } catch (err) {
        warnings.push(
          `Não foi possível carregar transações da conta ${externalAccountId}: ${
            err instanceof Error ? err.message : 'erro desconhecido'
          }`
        );
      }
    }

    // 4. Faturas e transações dos cartões
    for (const [externalCardId, localCardId] of cardIdMap.entries()) {
      try {
        const bills = await adapter.fetchCreditCardBills(externalCardId);
        const billStatements: InStatement[] = bills.map((bill) => ({
          sql: `INSERT INTO credit_card_bills (
                  id, card_id, external_id, closing_date, due_date,
                  total_amount, minimum_payment_amount, currency_code, allows_installments
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                ON CONFLICT(card_id, external_id) DO UPDATE SET
                  closing_date = excluded.closing_date,
                  due_date = excluded.due_date,
                  total_amount = excluded.total_amount,
                  minimum_payment_amount = excluded.minimum_payment_amount,
                  currency_code = excluded.currency_code,
                  allows_installments = excluded.allows_installments`,
          args: [
            crypto.randomUUID(),
            localCardId,
            bill.externalId,
            bill.closingDate,
            bill.dueDate,
            bill.totalAmount,
            bill.minimumPaymentAmount,
            bill.currencyCode,
            bill.allowsInstallments ? 1 : 0,
          ],
        }));
        if (billStatements.length > 0) {
          await this.db.batch(billStatements, 'write');
        }
        billsSynced += bills.length;
      } catch (err) {
        warnings.push(
          `Não foi possível carregar faturas do cartão ${externalCardId}: ${
            err instanceof Error ? err.message : 'erro desconhecido'
          }`
        );
      }

      try {
        const txs = await adapter.fetchTransactions(externalCardId);
        transactionsSynced += await this.upsertProviderTransactions(
          connection.provider,
          'CARD',
          localCardId,
          txs
        );
      } catch (err) {
        warnings.push(
          `Não foi possível carregar transações do cartão ${externalCardId}: ${
            err instanceof Error ? err.message : 'erro desconhecido'
          }`
        );
      }
    }

    // 5. Atualiza metadados da conexão
    await this.db.execute({
      sql: `UPDATE provider_connections
            SET institution_name = ?, institution_logo_url = ?, status = ?,
                raw_status = ?, error_message = ?, last_synced_at = ?, updated_at = ?
            WHERE id = ?`,
      args: [
        remoteConnection.institutionName,
        remoteConnection.institutionLogoUrl,
        remoteConnection.status,
        remoteConnection.rawStatus,
        remoteConnection.errorMessage,
        now,
        now,
        connectionId,
      ],
    });

    return {
      connection: await this.getConnectionById(connectionId),
      accountsSynced,
      cardsSynced,
      billsSynced,
      transactionsSynced,
      warnings,
    };
  }

  private async upsertProviderTransactions(
    provider: ProviderKey,
    targetType: 'ACCOUNT' | 'CARD',
    targetId: string,
    txs: NormalizedTransaction[]
  ): Promise<number> {
    if (txs.length === 0) return 0;

    const now = new Date().toISOString();
    const chunkSize = 150;

    for (let i = 0; i < txs.length; i += chunkSize) {
      const slice = txs.slice(i, i + chunkSize);
      const statements: InStatement[] = slice.map((tx) => ({
        sql: `INSERT INTO transactions (
                id, source_type, provider, external_id, target_type, target_id,
                date, description, amount, direction, currency_code, category,
                status, payment_method, installment_number, total_installments,
                bill_id, notes, created_at
              ) VALUES (?, 'PROVIDER', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, ?)
              ON CONFLICT(provider, external_id) DO UPDATE SET
                target_type = excluded.target_type,
                target_id = excluded.target_id,
                date = excluded.date,
                description = excluded.description,
                amount = excluded.amount,
                direction = excluded.direction,
                currency_code = excluded.currency_code,
                category = excluded.category,
                status = excluded.status,
                payment_method = excluded.payment_method,
                installment_number = excluded.installment_number,
                total_installments = excluded.total_installments,
                bill_id = excluded.bill_id`,
        args: [
          crypto.randomUUID(),
          provider,
          tx.externalId,
          targetType,
          targetId,
          tx.date,
          tx.description,
          tx.amount,
          tx.direction,
          tx.currencyCode,
          tx.category,
          tx.status,
          tx.paymentMethod,
          tx.installmentNumber,
          tx.totalInstallments,
          tx.externalBillId,
          now,
        ] as InValue[],
      }));

      await this.db.batch(statements, 'write');
    }

    return txs.length;
  }

  async deleteConnection(connectionId: string, deleteRemote = true): Promise<void> {
    const connection = await this.getConnectionById(connectionId);
    const adapter = this.registry.get(connection.provider);

    if (deleteRemote && adapter.isConfigured()) {
      try {
        await adapter.deleteConnection(connection.externalConnectionId);
      } catch (err) {
        if (!(err instanceof DomainError && err.statusCode === 404)) {
          throw err;
        }
      }
    }

    await this.db.batch(
      [
        {
          sql: `DELETE FROM transactions
                WHERE target_type = 'ACCOUNT'
                  AND target_id IN (SELECT id FROM accounts WHERE connection_id = ?)`,
          args: [connectionId],
        },
        {
          sql: `DELETE FROM transactions
                WHERE target_type = 'CARD'
                  AND target_id IN (SELECT id FROM credit_cards WHERE connection_id = ?)`,
          args: [connectionId],
        },
        {
          sql: 'DELETE FROM provider_connections WHERE id = ?',
          args: [connectionId],
        },
      ],
      'write'
    );
  }

  async handleWebhook(
    providerKey: ProviderKey,
    payload: unknown
  ): Promise<{ handled: boolean; event: string }> {
    const adapter = this.registry.get(providerKey);
    if (!adapter.parseWebhook) {
      return { handled: false, event: 'unsupported' };
    }

    const parsed = adapter.parseWebhook(payload);
    if (!parsed.externalConnectionId || parsed.action === 'IGNORE') {
      return { handled: false, event: parsed.event };
    }

    const rowRes = await this.db.execute({
      sql: `SELECT id FROM provider_connections WHERE provider = ? AND external_connection_id = ?`,
      args: [providerKey, parsed.externalConnectionId],
    });
    const rowId = rowRes.rows[0]?.id ? String(rowRes.rows[0].id) : null;

    if (!rowId) {
      if (parsed.action === 'SYNC') {
        await this.registerAndSyncConnection(providerKey, parsed.externalConnectionId);
        return { handled: true, event: parsed.event };
      }
      return { handled: false, event: parsed.event };
    }

    if (parsed.action === 'DELETE') {
      await this.deleteConnection(rowId, false);
      return { handled: true, event: parsed.event };
    }

    await this.syncConnection(rowId, false);
    return { handled: true, event: parsed.event };
  }
}

export async function getSyncService(): Promise<ProviderSyncService> {
  const db = await getDb();
  return new ProviderSyncService(db, getProviderRegistry());
}
