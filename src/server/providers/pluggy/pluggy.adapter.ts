import crypto from 'node:crypto';
import type {
  AccountKind,
  CardBrand,
  CardStatus,
  ConnectionStatus,
  ConnectSession,
  ProviderCapabilities,
  TransactionDirection,
  TransactionStatus,
} from '@/lib/types';
import { getServerEnv } from '../../env';
import { DomainError } from '../../errors';
import type {
  CreateConnectSessionParams,
  FetchTransactionsParams,
  FinancialProviderAdapter,
  NormalizedAccount,
  NormalizedBill,
  NormalizedCard,
  NormalizedConnection,
  NormalizedTransaction,
  NormalizedWebhookEvent,
  WebhookVerificationInput,
} from '../types';
import type {
  PluggyAccount,
  PluggyAuthResponse,
  PluggyBill,
  PluggyConnectTokenResponse,
  PluggyCursorResponse,
  PluggyErrorBody,
  PluggyItem,
  PluggyPaginatedResponse,
  PluggyTransaction,
} from './pluggy.types';

const API_KEY_TTL_MS = 105 * 60 * 1000; // 1h45m (API Key Pluggy dura 2h)
const CONNECT_TOKEN_TTL_MS = 30 * 60 * 1000; // 30 minutos

function mapItemStatus(status: string): ConnectionStatus {
  switch (status.toUpperCase()) {
    case 'UPDATED':
      return 'CONNECTED';
    case 'UPDATING':
      return 'SYNCING';
    case 'WAITING_USER_INPUT':
    case 'WAITING_USER_ACTION':
      return 'ACTION_REQUIRED';
    case 'OUTDATED':
      return 'OUTDATED';
    case 'LOGIN_ERROR':
    default:
      return 'ERROR';
  }
}

function mapAccountKind(subtype?: string | null): AccountKind {
  switch ((subtype ?? '').toUpperCase()) {
    case 'CHECKING_ACCOUNT':
      return 'CHECKING';
    case 'SAVINGS_ACCOUNT':
      return 'SAVINGS';
    case 'INVESTMENT':
      return 'INVESTMENT';
    default:
      return 'OTHER';
  }
}

function mapCardBrand(brand?: string | null): CardBrand {
  const normalized = (brand ?? '').toUpperCase();
  if (normalized.includes('MASTER')) return 'MASTERCARD';
  if (normalized.includes('VISA')) return 'VISA';
  if (normalized.includes('ELO')) return 'ELO';
  if (normalized.includes('AMEX') || normalized.includes('AMERICAN')) return 'AMEX';
  if (normalized.includes('HIPER')) return 'HIPERCARD';
  return 'OTHER';
}

function mapCardStatus(status?: string | null): CardStatus {
  switch ((status ?? '').toUpperCase()) {
    case 'BLOCKED':
      return 'BLOCKED';
    case 'CANCELLED':
      return 'CANCELLED';
    default:
      return 'ACTIVE';
  }
}

function extractLastFourDigits(raw?: string | null): string | null {
  if (!raw) return null;
  const digits = raw.replace(/\D/g, '');
  if (digits.length >= 4) return digits.slice(-4);
  return raw.slice(-4);
}

function mapDirection(tx: PluggyTransaction): TransactionDirection {
  const type = (tx.type ?? '').toUpperCase();
  if (type === 'CREDIT') return 'INCOME';
  if (type === 'DEBIT') return 'EXPENSE';
  return tx.amount >= 0 ? 'INCOME' : 'EXPENSE';
}

function mapTransactionStatus(status?: string | null): TransactionStatus {
  return (status ?? '').toUpperCase() === 'PENDING' ? 'PENDING' : 'POSTED';
}

export class PluggyProviderAdapter implements FinancialProviderAdapter {
  public readonly key = 'pluggy' as const;
  public readonly displayName = 'Meu Pluggy (Open Finance)';
  public readonly description =
    'Conecte suas contas bancárias e cartões via Open Finance usando o widget seguro da Pluggy ou importe conexões já feitas no Meu Pluggy.';

  public readonly capabilities: ProviderCapabilities = {
    supportsConnectWidget: true,
    supportsExistingConnectionImport: true,
    supportsAccounts: true,
    supportsCreditCards: true,
    supportsTransactions: true,
    supportsBills: true,
    supportsWebhooks: true,
  };

  private cachedApiKey: string | null = null;
  private cachedApiKeyExpiresAt = 0;

  isConfigured(): boolean {
    const { pluggy } = getServerEnv();
    return Boolean(pluggy.clientId && pluggy.clientSecret);
  }

  getConfigurationHint(): string {
    return 'Configure PLUGGY_CLIENT_ID e PLUGGY_CLIENT_SECRET em .env.local (obtidos em dashboard.pluggy.ai).';
  }

  private ensureConfigured(): void {
    if (!this.isConfigured()) {
      throw new DomainError(
        503,
        'PROVIDER_NOT_CONFIGURED',
        `As credenciais do Meu Pluggy ainda não foram configuradas. ${this.getConfigurationHint()}`
      );
    }
  }

  private async getApiKey(forceRefresh = false): Promise<string> {
    this.ensureConfigured();
    const { pluggy } = getServerEnv();

    if (!forceRefresh && this.cachedApiKey && Date.now() < this.cachedApiKeyExpiresAt) {
      return this.cachedApiKey;
    }

    const response = await fetch(`${pluggy.apiBaseUrl}/auth`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        clientId: pluggy.clientId,
        clientSecret: pluggy.clientSecret,
      }),
      cache: 'no-store',
    });

    if (!response.ok) {
      const body = (await response.json().catch(() => ({}))) as PluggyErrorBody;
      throw this.translatePluggyError(response.status, body, '/auth');
    }

    const data = (await response.json()) as PluggyAuthResponse;
    this.cachedApiKey = data.apiKey;
    this.cachedApiKeyExpiresAt = Date.now() + API_KEY_TTL_MS;
    return data.apiKey;
  }

  private async request<T>(
    path: string,
    init: RequestInit = {},
    allowAuthRetry = true
  ): Promise<T> {
    const { pluggy } = getServerEnv();
    const apiKey = await this.getApiKey(false);
    const headers = new Headers(init.headers);
    headers.set('X-API-KEY', apiKey);
    if (init.body && !headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json');
    }

    const response = await fetch(`${pluggy.apiBaseUrl}${path}`, {
      ...init,
      headers,
      cache: 'no-store',
    });

    if (response.status === 401 && allowAuthRetry) {
      this.cachedApiKey = null;
      this.cachedApiKeyExpiresAt = 0;
      return this.request<T>(path, init, false);
    }

    if (response.status === 204) {
      return undefined as T;
    }

    if (!response.ok) {
      const body = (await response.json().catch(() => ({}))) as PluggyErrorBody;
      throw this.translatePluggyError(response.status, body, path);
    }

    const text = await response.text();
    if (!text) return undefined as T;
    return JSON.parse(text) as T;
  }

  private translatePluggyError(
    status: number,
    body: PluggyErrorBody,
    endpoint: string
  ): DomainError {
    const codeDesc = body.codeDescription ?? `PLUGGY_HTTP_${status}`;
    const rawMessage = body.message ?? 'Erro inesperado na comunicação com a Pluggy.';

    switch (status) {
      case 400:
        return new DomainError(
          400,
          codeDesc,
          `Parâmetros inválidos enviados ao Pluggy (${endpoint}): ${rawMessage}`,
          body
        );
      case 401:
        return new DomainError(
          401,
          codeDesc,
          'Credenciais da Pluggy inválidas ou expiradas. Verifique PLUGGY_CLIENT_ID e PLUGGY_CLIENT_SECRET em .env.local.',
          body
        );
      case 403:
        return new DomainError(
          403,
          codeDesc,
          `Acesso negado pela Pluggy ao recurso ${endpoint}: ${rawMessage}`,
          body
        );
      case 404:
        return new DomainError(
          404,
          codeDesc,
          'Conexão ou recurso não encontrado na Pluggy. Verifique se o Item ID pertence à mesma aplicação do seu .env.local.',
          body
        );
      case 409:
        return new DomainError(409, codeDesc, 'Esta conexão bancária já existe na Pluggy.', body);
      case 429:
        return new DomainError(
          429,
          codeDesc,
          'Limite de requisições da Pluggy atingido temporariamente. Aguarde alguns segundos e tente novamente.',
          body
        );
      default:
        return new DomainError(
          502,
          codeDesc,
          `A API da Pluggy respondeu com erro (${status}): ${rawMessage}`,
          body
        );
    }
  }

  async createConnectSession(params: CreateConnectSessionParams = {}): Promise<ConnectSession> {
    const { pluggy } = getServerEnv();
    const payload: Record<string, unknown> = {
      options: {
        clientUserId: params.clientUserId ?? 'verda-default-user',
        avoidDuplicates: false,
        ...(params.webhookUrl || pluggy.webhookUrl
          ? { webhookUrl: params.webhookUrl ?? pluggy.webhookUrl }
          : {}),
        ...(params.oauthRedirectUri || pluggy.oauthRedirectUri
          ? { oauthRedirectUri: params.oauthRedirectUri ?? pluggy.oauthRedirectUri }
          : {}),
      },
    };

    if (params.externalConnectionId) {
      payload.itemId = params.externalConnectionId;
    }

    const data = await this.request<PluggyConnectTokenResponse>('/connect_token', {
      method: 'POST',
      body: JSON.stringify(payload),
    });

    const url = new URL(pluggy.connectUrl);
    url.searchParams.set('connect_token', data.accessToken);
    if (pluggy.includeSandbox) {
      url.searchParams.set('with_sandbox', 'true');
    }

    return {
      provider: this.key,
      mode: 'sdk',
      connectToken: data.accessToken,
      iframeUrl: url.toString(),
      includeSandbox: pluggy.includeSandbox,
      updateExternalConnectionId: params.externalConnectionId,
      expiresAt: new Date(Date.now() + CONNECT_TOKEN_TTL_MS).toISOString(),
    };
  }

  async getConnection(externalConnectionId: string): Promise<NormalizedConnection> {
    const item = await this.request<PluggyItem>(
      `/items/${encodeURIComponent(externalConnectionId)}`
    );
    return this.normalizeItem(item);
  }

  async triggerRefresh(externalConnectionId: string): Promise<NormalizedConnection> {
    const item = await this.request<PluggyItem>(
      `/items/${encodeURIComponent(externalConnectionId)}`,
      {
        method: 'PATCH',
        body: JSON.stringify({}),
      }
    );
    return this.normalizeItem(item);
  }

  private normalizeItem(item: PluggyItem): NormalizedConnection {
    return {
      externalConnectionId: item.id,
      institutionName: item.connector?.name ?? 'Instituição Conectada',
      institutionLogoUrl: item.connector?.imageUrl ?? null,
      status: mapItemStatus(item.status),
      rawStatus: item.executionStatus ? `${item.status} (${item.executionStatus})` : item.status,
      errorMessage: item.error?.message ?? null,
      lastUpdatedAt: item.lastUpdatedAt ?? item.updatedAt ?? null,
    };
  }

  async fetchAccountsAndCards(
    externalConnectionId: string,
    institutionName: string
  ): Promise<{ accounts: NormalizedAccount[]; cards: NormalizedCard[] }> {
    const response = await this.request<PluggyPaginatedResponse<PluggyAccount>>(
      `/accounts?itemId=${encodeURIComponent(externalConnectionId)}`
    );

    const accounts: NormalizedAccount[] = [];
    const cards: NormalizedCard[] = [];

    for (const acc of response.results ?? []) {
      const displayName = acc.marketingName || acc.name || 'Conta Bancária';
      const currencyCode = acc.currencyCode || 'BRL';

      if (acc.type === 'CREDIT' || acc.subtype === 'CREDIT_CARD') {
        const creditLimit = Number(acc.creditData?.creditLimit ?? 0);
        const currentBalance = Math.abs(Number(acc.balance ?? 0));
        const availableLimit =
          acc.creditData?.availableCreditLimit != null
            ? Number(acc.creditData.availableCreditLimit)
            : Math.max(0, creditLimit - currentBalance);

        cards.push({
          externalId: acc.id,
          institutionName,
          name: displayName,
          brand: mapCardBrand(acc.creditData?.brand),
          level: acc.creditData?.level ?? null,
          lastFourDigits: extractLastFourDigits(acc.number),
          currencyCode,
          creditLimit,
          availableLimit,
          currentBalance,
          balanceCloseDate: acc.creditData?.balanceCloseDate ?? null,
          balanceDueDate: acc.creditData?.balanceDueDate ?? null,
          minimumPayment:
            acc.creditData?.minimumPayment != null
              ? Number(acc.creditData.minimumPayment)
              : null,
          status: mapCardStatus(acc.creditData?.status),
        });
      } else {
        accounts.push({
          externalId: acc.id,
          institutionName,
          name: displayName,
          kind: mapAccountKind(acc.subtype),
          currencyCode,
          balance: Number(acc.balance ?? 0),
          maskedNumber: acc.number ?? acc.bankData?.transferNumber ?? null,
        });
      }
    }

    return { accounts, cards };
  }

  async fetchTransactions(
    externalAccountId: string,
    params: FetchTransactionsParams = {}
  ): Promise<NormalizedTransaction[]> {
    const maxPages = params.maxPages ?? 10;
    const all: NormalizedTransaction[] = [];

    const initialQuery = new URLSearchParams({ accountId: externalAccountId });
    if (params.from) initialQuery.set('dateFrom', params.from);
    if (params.to) initialQuery.set('dateTo', params.to);

    let nextPath: string | null = `/v2/transactions?${initialQuery.toString()}`;
    let pagesFetched = 0;

    while (nextPath && pagesFetched < maxPages) {
      const response: PluggyCursorResponse<PluggyTransaction> = await this.request(nextPath);
      pagesFetched += 1;

      for (const tx of response.results ?? []) {
        const description =
          tx.merchant?.name || tx.description || tx.descriptionRaw || 'Transação bancária';

        all.push({
          externalId: tx.id,
          date: tx.date,
          description,
          amount: Math.abs(Number(tx.amount ?? 0)),
          direction: mapDirection(tx),
          currencyCode: tx.currencyCode || 'BRL',
          category: tx.category || 'Outros',
          status: mapTransactionStatus(tx.status),
          paymentMethod:
            tx.paymentMethod ||
            tx.operationType ||
            tx.paymentData?.paymentMethod ||
            tx.creditCardMetadata?.paymentType ||
            null,
          installmentNumber: tx.creditCardMetadata?.installmentNumber ?? null,
          totalInstallments: tx.creditCardMetadata?.totalInstallments ?? null,
          externalBillId: tx.creditCardMetadata?.billId ?? null,
        });
      }

      const rawNext = response.next?.trim();
      if (!rawNext) {
        nextPath = null;
      } else if (rawNext.startsWith('http://') || rawNext.startsWith('https://')) {
        const parsed = new URL(rawNext);
        nextPath = `${parsed.pathname}${parsed.search}`;
      } else if (rawNext.startsWith('/')) {
        nextPath = rawNext;
      } else if (rawNext.startsWith('?')) {
        nextPath = `/v2/transactions${rawNext}`;
      } else {
        const cursorQuery = new URLSearchParams(initialQuery);
        cursorQuery.set('after', rawNext);
        nextPath = `/v2/transactions?${cursorQuery.toString()}`;
      }
    }

    return all;
  }

  async fetchCreditCardBills(externalCardId: string): Promise<NormalizedBill[]> {
    const response = await this.request<PluggyPaginatedResponse<PluggyBill>>(
      `/bills?accountId=${encodeURIComponent(externalCardId)}`
    );

    return (response.results ?? []).map((bill) => ({
      externalId: bill.id,
      closingDate: bill.billClosingDate ?? null,
      dueDate: bill.dueDate,
      totalAmount: Math.abs(Number(bill.totalAmount ?? 0)),
      minimumPaymentAmount:
        bill.minimumPaymentAmount != null ? Number(bill.minimumPaymentAmount) : null,
      currencyCode: bill.totalAmountCurrencyCode || 'BRL',
      allowsInstallments: Boolean(bill.allowsInstallments),
    }));
  }

  async deleteConnection(externalConnectionId: string): Promise<void> {
    await this.request<void>(`/items/${encodeURIComponent(externalConnectionId)}`, {
      method: 'DELETE',
    });
  }

  verifyWebhook({ rawBody, headers, url }: WebhookVerificationInput): boolean {
    const { pluggy } = getServerEnv();
    const secret = pluggy.webhookSecret;

    // If no PLUGGY_WEBHOOK_SECRET is configured, allow deliveries (useful during initial setup)
    if (!secret) return true;

    const safeCompare = (a: string, b: string): boolean => {
      const bufA = Buffer.from(a);
      const bufB = Buffer.from(b);
      if (bufA.length !== bufB.length) return false;
      return crypto.timingSafeEqual(bufA, bufB);
    };

    // 1. Direct shared secret via query param (?secret=...) or custom header (X-Webhook-Secret)
    const providedSharedSecret =
      headers.get('x-webhook-secret') || url.searchParams.get('secret') || '';
    if (providedSharedSecret && safeCompare(providedSharedSecret, secret)) {
      return true;
    }

    // 2. Pluggy HMAC signature header: X-Pluggy-Signature: t=<timestamp>,v1=<hex>
    const sigHeader = headers.get('x-pluggy-signature') || '';
    if (!sigHeader) return false;

    const parts = Object.fromEntries(
      sigHeader
        .split(',')
        .map((kv) => kv.trim().split('='))
        .filter((pair) => pair.length === 2)
    ) as { t?: string; v1?: string };

    const expectedFromRaw = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');

    if (parts.t && parts.v1) {
      const expectedTimestamped = crypto
        .createHmac('sha256', secret)
        .update(`${parts.t}.${rawBody}`)
        .digest('hex');
      return safeCompare(parts.v1, expectedTimestamped) || safeCompare(parts.v1, expectedFromRaw);
    }

    return safeCompare(sigHeader.trim(), expectedFromRaw);
  }

  parseWebhook(payload: unknown): NormalizedWebhookEvent {
    const data = (payload ?? {}) as { event?: string; itemId?: string };
    const event = data.event ?? 'unknown';
    const externalConnectionId = data.itemId;

    if (event === 'item/created' || event === 'item/updated' || event === 'item/error') {
      return { event, externalConnectionId, action: 'SYNC' };
    }
    if (event === 'item/deleted') {
      return { event, externalConnectionId, action: 'DELETE' };
    }
    return { event, externalConnectionId, action: 'IGNORE' };
  }
}
