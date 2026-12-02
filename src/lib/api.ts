import type {
  Account,
  ApiErrorResponse,
  ConnectSession,
  CreateLocalAccountInput,
  CreateLocalCardInput,
  CreateLocalTransactionInput,
  CreditCard,
  CreditCardBill,
  DashboardSummary,
  ProviderConnection,
  ProviderInfo,
  SyncResult,
  Transaction,
  UpdateLocalAccountInput,
  UpdateLocalCardInput,
} from '@/lib/types';

export class ApiClientError extends Error {
  public readonly status: number;
  public readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code;
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers);
  if (init?.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const response = await fetch(path, {
    ...init,
    headers,
    cache: 'no-store',
  });

  if (response.status === 204) {
    return undefined as T;
  }

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    if (response.status === 401 && typeof window !== 'undefined' && window.location.pathname !== '/login') {
      window.location.href = '/login';
    }
    const errPayload = data as ApiErrorResponse | null;
    throw new ApiClientError(
      response.status,
      errPayload?.error?.code ?? `HTTP_${response.status}`,
      errPayload?.error?.message ?? 'Não foi possível concluir a operação.'
    );
  }

  return data as T;
}

export const api = {
  getAuthSession(): Promise<{ authEnabled: boolean; authenticated: boolean }> {
    return request('/api/auth/session');
  },

  logout(): Promise<{ ok: boolean }> {
    return request('/api/auth/logout', { method: 'POST' });
  },

  getSummary(month?: string): Promise<DashboardSummary> {
    const query = month ? `?month=${encodeURIComponent(month)}` : '';
    return request<DashboardSummary>(`/api/summary${query}`);
  },

  getProviders(): Promise<{ providers: ProviderInfo[] }> {
    return request('/api/providers');
  },

  createConnectSession(
    providerKey: string,
    payload?: { connectionId?: string }
  ): Promise<ConnectSession> {
    return request(`/api/providers/${encodeURIComponent(providerKey)}/connect-session`, {
      method: 'POST',
      body: JSON.stringify(payload ?? {}),
    });
  },

  registerConnection(
    providerKey: string,
    externalConnectionId: string
  ): Promise<SyncResult> {
    return request(`/api/providers/${encodeURIComponent(providerKey)}/connections`, {
      method: 'POST',
      body: JSON.stringify({ externalConnectionId }),
    });
  },

  getConnections(): Promise<{ connections: ProviderConnection[] }> {
    return request('/api/connections');
  },

  syncConnection(id: string, triggerRefresh = false): Promise<SyncResult> {
    return request(`/api/connections/${encodeURIComponent(id)}/sync`, {
      method: 'POST',
      body: JSON.stringify({ triggerRefresh }),
    });
  },

  deleteConnection(id: string, keepRemote = false): Promise<void> {
    const query = keepRemote ? '?keepRemote=true' : '';
    return request(`/api/connections/${encodeURIComponent(id)}${query}`, {
      method: 'DELETE',
    });
  },

  getAccounts(): Promise<{ accounts: Account[] }> {
    return request('/api/accounts');
  },

  createAccount(input: CreateLocalAccountInput): Promise<Account> {
    return request('/api/accounts', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  updateAccount(id: string, input: UpdateLocalAccountInput): Promise<Account> {
    return request(`/api/accounts/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(input),
    });
  },

  deleteAccount(id: string): Promise<void> {
    return request(`/api/accounts/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },

  getCards(): Promise<{ cards: CreditCard[] }> {
    return request('/api/cards');
  },

  createCard(input: CreateLocalCardInput): Promise<CreditCard> {
    return request('/api/cards', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  updateCard(id: string, input: UpdateLocalCardInput): Promise<CreditCard> {
    return request(`/api/cards/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(input),
    });
  },

  deleteCard(id: string): Promise<void> {
    return request(`/api/cards/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },

  getCardBills(id: string): Promise<{ bills: CreditCardBill[] }> {
    return request(`/api/cards/${encodeURIComponent(id)}/bills`);
  },

  getTransactions(params?: {
    targetType?: 'ACCOUNT' | 'CARD';
    targetId?: string;
    sourceType?: 'LOCAL' | 'PROVIDER';
    direction?: 'INCOME' | 'EXPENSE';
    search?: string;
    month?: string;
    limit?: number;
  }): Promise<{ transactions: Transaction[] }> {
    const query = new URLSearchParams();
    if (params?.targetType) query.set('targetType', params.targetType);
    if (params?.targetId) query.set('targetId', params.targetId);
    if (params?.sourceType) query.set('sourceType', params.sourceType);
    if (params?.direction) query.set('direction', params.direction);
    if (params?.search) query.set('search', params.search);
    if (params?.month) query.set('month', params.month);
    if (params?.limit) query.set('limit', String(params.limit));
    const qs = query.toString();
    return request(`/api/transactions${qs ? `?${qs}` : ''}`);
  },

  createTransaction(input: CreateLocalTransactionInput): Promise<Transaction> {
    return request('/api/transactions', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  deleteTransaction(id: string): Promise<void> {
    return request(`/api/transactions/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },

  seedDemo(): Promise<{ created: boolean; message: string }> {
    return request('/api/demo/seed', { method: 'POST' });
  },
};
