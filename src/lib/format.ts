import type { AccountKind, CardBrand, ConnectionStatus, Transaction } from '@/lib/types';

export function getCurrentMonthKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export function getMonthKeyFromDate(isoDate: string): string {
  return isoDate.slice(0, 7);
}

export function shiftMonthKey(monthKey: string, deltaMonths: number): string {
  const [yStr, mStr] = monthKey.split('-');
  const date = new Date(Number(yStr), Number(mStr) - 1 + deltaMonths, 1);
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export function formatMonthLabel(monthKey: string): string {
  const [yStr, mStr] = monthKey.split('-');
  const date = new Date(Number(yStr), Number(mStr) - 1, 15);
  if (Number.isNaN(date.getTime())) return monthKey;
  const formatted = new Intl.DateTimeFormat('pt-BR', {
    month: 'long',
    year: 'numeric',
  }).format(date);
  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

export interface MonthlyTransactionGroup {
  monthKey: string;
  label: string;
  transactions: Transaction[];
  income: number;
  expense: number;
}

export function groupTransactionsByMonth(transactions: Transaction[]): MonthlyTransactionGroup[] {
  const map = new Map<string, MonthlyTransactionGroup>();

  for (const tx of transactions) {
    const key = getMonthKeyFromDate(tx.date);
    let group = map.get(key);
    if (!group) {
      group = {
        monthKey: key,
        label: formatMonthLabel(key),
        transactions: [],
        income: 0,
        expense: 0,
      };
      map.set(key, group);
    }
    group.transactions.push(tx);
    if (tx.direction === 'INCOME') {
      group.income += tx.amount;
    } else {
      group.expense += tx.amount;
    }
  }

  return Array.from(map.values()).sort((a, b) => b.monthKey.localeCompare(a.monthKey));
}

export function formatCurrency(value: number, currency = 'BRL'): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

export function formatDate(isoDate?: string | null): string {
  if (!isoDate) return '—';
  const normalized = isoDate.length === 10 ? `${isoDate}T12:00:00` : isoDate;
  const date = new Date(normalized);
  if (Number.isNaN(date.getTime())) return isoDate;
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function formatDateTime(isoDate?: string | null): string {
  if (!isoDate) return 'Nunca sincronizado';
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return isoDate;
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function getAccountKindLabel(kind: AccountKind): string {
  const labels: Record<AccountKind, string> = {
    CHECKING: 'Conta Corrente',
    SAVINGS: 'Poupança / Reserva',
    CASH: 'Carteira / Dinheiro',
    INVESTMENT: 'Investimentos',
    OTHER: 'Outra Conta',
  };
  return labels[kind] ?? 'Conta';
}

export function getCardBrandLabel(brand: CardBrand): string {
  const labels: Record<CardBrand, string> = {
    MASTERCARD: 'Mastercard',
    VISA: 'Visa',
    ELO: 'Elo',
    AMEX: 'American Express',
    HIPERCARD: 'Hipercard',
    OTHER: 'Outra bandeira',
  };
  return labels[brand] ?? brand;
}

export function getConnectionStatusInfo(status: ConnectionStatus): {
  label: string;
  tone: 'success' | 'info' | 'warning' | 'danger';
} {
  switch (status) {
    case 'CONNECTED':
      return { label: 'Conectado', tone: 'success' };
    case 'SYNCING':
      return { label: 'Sincronizando', tone: 'info' };
    case 'ACTION_REQUIRED':
      return { label: 'Ação necessária', tone: 'warning' };
    case 'OUTDATED':
      return { label: 'Atualização pendente', tone: 'warning' };
    case 'ERROR':
    default:
      return { label: 'Erro de conexão', tone: 'danger' };
  }
}

export function getProviderLabel(provider?: string | null): string {
  if (!provider) return 'Local';
  if (provider === 'pluggy') return 'Meu Pluggy';
  return provider.charAt(0).toUpperCase() + provider.slice(1);
}

export const COMMON_CATEGORIES = [
  'Alimentação',
  'Moradia',
  'Transporte',
  'Saúde',
  'Educação',
  'Lazer',
  'Compras',
  'Contas e Serviços',
  'Renda',
  'Investimentos',
  'Transferências',
  'Outros',
];
