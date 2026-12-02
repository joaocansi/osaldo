// ============================================================================
// Contratos Unificados — Verda Finanças (Local Finance + Provedores Bancários)
// ============================================================================

export type SourceType = 'LOCAL' | 'PROVIDER';

/** Identificador extensível de provedores financeiros */
export type ProviderKey = 'pluggy' | (string & {});

export type AccountKind = 'CHECKING' | 'SAVINGS' | 'CASH' | 'INVESTMENT' | 'OTHER';

export type CardBrand = 'MASTERCARD' | 'VISA' | 'ELO' | 'AMEX' | 'HIPERCARD' | 'OTHER';

export type CardStatus = 'ACTIVE' | 'BLOCKED' | 'CANCELLED';

export type TransactionTargetType = 'ACCOUNT' | 'CARD';

export type TransactionDirection = 'INCOME' | 'EXPENSE';

export type TransactionStatus = 'POSTED' | 'PENDING';

export type ConnectionStatus =
  | 'CONNECTED'
  | 'SYNCING'
  | 'ACTION_REQUIRED'
  | 'ERROR'
  | 'OUTDATED';

export interface ProviderCapabilities {
  supportsConnectWidget: boolean;
  supportsExistingConnectionImport: boolean;
  supportsAccounts: boolean;
  supportsCreditCards: boolean;
  supportsTransactions: boolean;
  supportsBills: boolean;
  supportsWebhooks: boolean;
}

export interface ProviderInfo {
  key: ProviderKey;
  displayName: string;
  description: string;
  configured: boolean;
  configurationHint: string;
  capabilities: ProviderCapabilities;
}

export interface ConnectSession {
  provider: ProviderKey;
  mode: 'iframe' | 'sdk' | 'redirect';
  connectToken: string;
  iframeUrl: string;
  includeSandbox: boolean;
  updateExternalConnectionId?: string;
  expiresAt: string;
}

export interface ProviderConnection {
  id: string;
  provider: ProviderKey;
  externalConnectionId: string;
  institutionName: string;
  institutionLogoUrl: string | null;
  status: ConnectionStatus;
  rawStatus: string | null;
  errorMessage: string | null;
  accountsCount: number;
  cardsCount: number;
  lastSyncedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Account {
  id: string;
  sourceType: SourceType;
  provider: ProviderKey | null;
  connectionId: string | null;
  externalId: string | null;
  institutionName: string;
  name: string;
  kind: AccountKind;
  currencyCode: string;
  balance: number;
  maskedNumber: string | null;
  color: string | null;
  canAddManualTransactions: boolean;
  lastSyncedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateLocalAccountInput {
  name: string;
  institutionName?: string;
  kind: AccountKind;
  initialBalance: number;
  currencyCode?: string;
  color?: string;
}

export interface UpdateLocalAccountInput {
  name?: string;
  institutionName?: string;
  kind?: AccountKind;
  balance?: number;
  color?: string;
}

export interface CreditCard {
  id: string;
  sourceType: SourceType;
  provider: ProviderKey | null;
  connectionId: string | null;
  externalId: string | null;
  institutionName: string;
  name: string;
  brand: CardBrand;
  level: string | null;
  lastFourDigits: string | null;
  currencyCode: string;
  creditLimit: number;
  availableLimit: number;
  currentBalance: number;
  closingDay: number | null;
  dueDay: number | null;
  balanceCloseDate: string | null;
  balanceDueDate: string | null;
  minimumPayment: number | null;
  status: CardStatus;
  canAddManualTransactions: boolean;
  lastSyncedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateLocalCardInput {
  name: string;
  institutionName?: string;
  brand: CardBrand;
  lastFourDigits?: string;
  creditLimit: number;
  currentBalance?: number;
  closingDay?: number;
  dueDay?: number;
  currencyCode?: string;
}

export interface UpdateLocalCardInput {
  name?: string;
  institutionName?: string;
  brand?: CardBrand;
  lastFourDigits?: string;
  creditLimit?: number;
  closingDay?: number;
  dueDay?: number;
}

export interface CreditCardBill {
  id: string;
  cardId: string;
  externalId: string | null;
  closingDate: string | null;
  dueDate: string;
  totalAmount: number;
  minimumPaymentAmount: number | null;
  currencyCode: string;
  allowsInstallments: boolean;
}

export interface Transaction {
  id: string;
  sourceType: SourceType;
  provider: ProviderKey | null;
  externalId: string | null;
  targetType: TransactionTargetType;
  targetId: string;
  targetName: string;
  institutionName: string;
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
  billId: string | null;
  notes: string | null;
  isEditable: boolean;
  createdAt: string;
}

export interface CreateLocalTransactionInput {
  targetType: TransactionTargetType;
  targetId: string;
  date: string;
  description: string;
  amount: number;
  direction: TransactionDirection;
  category: string;
  status?: TransactionStatus;
  paymentMethod?: string;
  installmentNumber?: number;
  totalInstallments?: number;
  notes?: string;
}

export interface CategoryBreakdownItem {
  category: string;
  total: number;
  percentage: number;
  count: number;
}

export interface DashboardSummary {
  totalBalance: number;
  localBalance: number;
  providerBalance: number;
  totalCardDebt: number;
  totalCardLimit: number;
  totalCardAvailableLimit: number;
  monthlyIncome: number;
  monthlyExpense: number;
  monthlyNet: number;
  accountsCount: number;
  localAccountsCount: number;
  providerAccountsCount: number;
  cardsCount: number;
  localCardsCount: number;
  providerCardsCount: number;
  activeConnectionsCount: number;
  topExpenseCategories: CategoryBreakdownItem[];
  recentTransactions: Transaction[];
}

export interface SyncResult {
  connection: ProviderConnection;
  accountsSynced: number;
  cardsSynced: number;
  billsSynced: number;
  transactionsSynced: number;
  warnings: string[];
}

export interface ApiErrorResponse {
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}
