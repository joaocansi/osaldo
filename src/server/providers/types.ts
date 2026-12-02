import type {
  AccountKind,
  CardBrand,
  CardStatus,
  ConnectionStatus,
  ConnectSession,
  ProviderCapabilities,
  ProviderKey,
  TransactionDirection,
  TransactionStatus,
} from '@/lib/types';

export interface NormalizedConnection {
  externalConnectionId: string;
  institutionName: string;
  institutionLogoUrl: string | null;
  status: ConnectionStatus;
  rawStatus: string | null;
  errorMessage: string | null;
  lastUpdatedAt: string | null;
}

export interface NormalizedAccount {
  externalId: string;
  institutionName: string;
  name: string;
  kind: AccountKind;
  currencyCode: string;
  balance: number;
  maskedNumber: string | null;
}

export interface NormalizedCard {
  externalId: string;
  institutionName: string;
  name: string;
  brand: CardBrand;
  level: string | null;
  lastFourDigits: string | null;
  currencyCode: string;
  creditLimit: number;
  availableLimit: number;
  currentBalance: number;
  balanceCloseDate: string | null;
  balanceDueDate: string | null;
  minimumPayment: number | null;
  status: CardStatus;
}

export interface NormalizedBill {
  externalId: string;
  closingDate: string | null;
  dueDate: string;
  totalAmount: number;
  minimumPaymentAmount: number | null;
  currencyCode: string;
  allowsInstallments: boolean;
}

export interface NormalizedTransaction {
  externalId: string;
  date: string;
  description: string;
  amount: number;
  direction: TransactionDirection;
  currencyCode: string;
  category: string;
  status: TransactionStatus;
  paymentMethod: string | null;
  installmentNumber: number | null;
  totalInstallments: number | null;
  externalBillId: string | null;
}

export interface CreateConnectSessionParams {
  clientUserId?: string;
  externalConnectionId?: string;
  webhookUrl?: string;
  oauthRedirectUri?: string;
}

export interface FetchTransactionsParams {
  from?: string;
  to?: string;
  maxPages?: number;
}

export interface NormalizedWebhookEvent {
  event: string;
  externalConnectionId?: string;
  action: 'SYNC' | 'DELETE' | 'IGNORE';
}

export interface WebhookVerificationInput {
  rawBody: string;
  headers: Headers;
  url: URL;
}

export interface FinancialProviderAdapter {
  readonly key: ProviderKey;
  readonly displayName: string;
  readonly description: string;
  readonly capabilities: ProviderCapabilities;

  isConfigured(): boolean;
  getConfigurationHint(): string;

  createConnectSession(params?: CreateConnectSessionParams): Promise<ConnectSession>;
  getConnection(externalConnectionId: string): Promise<NormalizedConnection>;
  triggerRefresh?(externalConnectionId: string): Promise<NormalizedConnection>;
  fetchAccountsAndCards(
    externalConnectionId: string,
    institutionName: string
  ): Promise<{ accounts: NormalizedAccount[]; cards: NormalizedCard[] }>;
  fetchTransactions(
    externalAccountId: string,
    params?: FetchTransactionsParams
  ): Promise<NormalizedTransaction[]>;
  fetchCreditCardBills(externalCardId: string): Promise<NormalizedBill[]>;
  deleteConnection(externalConnectionId: string): Promise<void>;
  verifyWebhook?(input: WebhookVerificationInput): boolean;
  parseWebhook?(payload: unknown): NormalizedWebhookEvent;
}
