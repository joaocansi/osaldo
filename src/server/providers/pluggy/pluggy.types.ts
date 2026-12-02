export interface PluggyAuthResponse {
  apiKey: string;
}

export interface PluggyConnectTokenResponse {
  accessToken: string;
}

export interface PluggyErrorBody {
  code?: number;
  codeDescription?: string;
  message?: string;
}

export interface PluggyConnector {
  id: number;
  name: string;
  imageUrl?: string | null;
}

export interface PluggyItem {
  id: string;
  connector?: PluggyConnector | null;
  status: string;
  executionStatus?: string | null;
  error?: {
    code?: string;
    message?: string;
  } | null;
  createdAt?: string;
  updatedAt?: string;
  lastUpdatedAt?: string | null;
  clientUserId?: string | null;
}

export interface PluggyAccount {
  id: string;
  itemId: string;
  type: 'BANK' | 'CREDIT' | string;
  subtype?: string | null;
  number?: string | null;
  name?: string | null;
  marketingName?: string | null;
  balance: number;
  currencyCode?: string | null;
  bankData?: {
    transferNumber?: string | null;
  } | null;
  creditData?: {
    level?: string | null;
    brand?: string | null;
    balanceCloseDate?: string | null;
    balanceDueDate?: string | null;
    availableCreditLimit?: number | null;
    minimumPayment?: number | null;
    creditLimit?: number | null;
    status?: string | null;
  } | null;
}

export interface PluggyTransaction {
  id: string;
  accountId: string;
  date: string;
  description?: string | null;
  descriptionRaw?: string | null;
  currencyCode?: string | null;
  amount: number;
  category?: string | null;
  type?: 'DEBIT' | 'CREDIT' | string;
  status?: 'POSTED' | 'PENDING' | string;
  operationType?: string | null;
  paymentMethod?: string | null;
  creditCardMetadata?: {
    installmentNumber?: number | null;
    totalInstallments?: number | null;
    billId?: string | null;
    paymentType?: string | null;
  } | null;
  paymentData?: {
    paymentMethod?: string | null;
  } | null;
  merchant?: {
    name?: string | null;
  } | null;
}

export interface PluggyBill {
  id: string;
  dueDate: string;
  billClosingDate?: string | null;
  totalAmount: number;
  totalAmountCurrencyCode?: string | null;
  minimumPaymentAmount?: number | null;
  allowsInstallments?: boolean;
}

export interface PluggyPaginatedResponse<T> {
  page: number;
  total: number;
  totalPages: number;
  results: T[];
}

export interface PluggyCursorResponse<T> {
  results: T[];
  next?: string | null;
}
