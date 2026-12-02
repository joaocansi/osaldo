'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  CreditCard as CreditCardIcon,
  Lock,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import type { CreditCard, Transaction } from '@/lib/types';
import { api } from '@/lib/api';
import {
  formatCurrency,
  formatDate,
  getCardBrandLabel,
  getCurrentMonthKey,
  getMonthKeyFromDate,
  getProviderLabel,
  groupTransactionsByMonth,
} from '@/lib/format';
import { MonthNavigator } from './MonthNavigator';

interface CardTransactionsModalProps {
  card: CreditCard;
  onAddLocalTransaction?: (cardId: string) => void;
  onDeleteLocalTransaction: (tx: Transaction) => Promise<void>;
  onOpenInFullStatement: (cardId: string) => void;
  onClose: () => void;
}

export function CardTransactionsModal({
  card,
  onAddLocalTransaction,
  onDeleteLocalTransaction,
  onOpenInFullStatement,
  onClose,
}: CardTransactionsModalProps) {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedMonth, setSelectedMonth] = useState<string>('ALL');
  const [search, setSearch] = useState('');

  const isLocal = card.sourceType === 'LOCAL';

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .getTransactions({ targetType: 'CARD', targetId: card.id, limit: 2000 })
      .then((res) => {
        if (!active) return;
        setTransactions(res.transactions);
        if (res.transactions.length > 0) {
          const latestMonth = getMonthKeyFromDate(res.transactions[0].date);
          setSelectedMonth(latestMonth || getCurrentMonthKey());
        } else {
          setSelectedMonth(getCurrentMonthKey());
        }
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Erro ao carregar transações do cartão.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [card.id]);

  const availableMonths = useMemo(
    () =>
      Array.from(new Set(transactions.map((t) => getMonthKeyFromDate(t.date)))).sort((a, b) =>
        b.localeCompare(a)
      ),
    [transactions]
  );

  const filtered = useMemo(() => {
    return transactions.filter((tx) => {
      if (selectedMonth !== 'ALL' && getMonthKeyFromDate(tx.date) !== selectedMonth) {
        return false;
      }
      if (search.trim()) {
        const term = search.trim().toLowerCase();
        const hay = `${tx.description} ${tx.category} ${tx.paymentMethod ?? ''}`.toLowerCase();
        if (!hay.includes(term)) return false;
      }
      return true;
    });
  }, [transactions, selectedMonth, search]);

  const groups = useMemo(() => groupTransactionsByMonth(filtered), [filtered]);

  const totalPurchases = filtered
    .filter((t) => t.direction === 'EXPENSE')
    .reduce((sum, t) => sum + t.amount, 0);
  const totalCredits = filtered
    .filter((t) => t.direction === 'INCOME')
    .reduce((sum, t) => sum + t.amount, 0);

  async function handleDelete(tx: Transaction) {
    await onDeleteLocalTransaction(tx);
    setTransactions((prev) => prev.filter((item) => item.id !== tx.id));
  }

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={`Transações do cartão ${card.name}`}
    >
      <div className="modal-card wide" style={{ maxWidth: 880 }}>
        <div className="modal-header">
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 6 }}>
              <span className={`badge ${isLocal ? 'badge-local' : 'badge-provider'}`}>
                {isLocal ? 'Cartão Local' : getProviderLabel(card.provider)}
              </span>
              <span className="badge badge-neutral">
                {getCardBrandLabel(card.brand)}
                {card.lastFourDigits ? ` · •••• ${card.lastFourDigits}` : ''}
              </span>
            </div>
            <h2 className="modal-title">Transações — {card.name}</h2>
            <p className="card-subtitle">
              {card.institutionName} · Limite disponível: {formatCurrency(card.availableLimit)}
            </p>
          </div>
          <button type="button" className="modal-close" onClick={onClose} aria-label="Fechar modal">
            <X size={22} />
          </button>
        </div>

        {!isLocal && (
          <div className="readonly-pill">
            <Lock size={16} style={{ flexShrink: 0 }} />
            Cartão sincronizado automaticamente ({getProviderLabel(card.provider)}) · Lançamentos
            manuais bloqueados
          </div>
        )}

        <MonthNavigator
          selectedMonth={selectedMonth}
          availableMonths={availableMonths}
          allowAll
          label="Mês do cartão"
          onChange={setSelectedMonth}
        />

        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
          <div style={{ position: 'relative', flex: 1, minWidth: 220 }}>
            <Search
              size={18}
              style={{
                position: 'absolute',
                left: 14,
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--gray-600)',
              }}
            />
            <input
              className="input"
              style={{ paddingLeft: 42 }}
              type="text"
              placeholder="Buscar compra ou categoria neste cartão..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          {isLocal && onAddLocalTransaction && (
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => {
                onClose();
                onAddLocalTransaction(card.id);
              }}
            >
              <Plus size={18} />
              Lançar compra
            </button>
          )}
        </div>

        {/* Resumo do período selecionado */}
        <div className="grid-3">
          <div className="card-beige" style={{ padding: 14 }}>
            <div style={{ fontSize: '0.875rem', color: 'var(--gray-600)' }}>Lançamentos</div>
            <div className="tabular" style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--green-900)' }}>
              {filtered.length}
            </div>
          </div>
          <div className="card-beige" style={{ padding: 14 }}>
            <div style={{ fontSize: '0.875rem', color: 'var(--gray-600)' }}>Compras / Gastos</div>
            <div className="tabular" style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--expense)' }}>
              - {formatCurrency(totalPurchases, card.currencyCode)}
            </div>
          </div>
          <div className="card-beige" style={{ padding: 14 }}>
            <div style={{ fontSize: '0.875rem', color: 'var(--gray-600)' }}>
              Pagamentos / Estornos
            </div>
            <div className="tabular" style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--income)' }}>
              + {formatCurrency(totalCredits, card.currencyCode)}
            </div>
          </div>
        </div>

        {loading && <p style={{ margin: 0 }}>Carregando transações do cartão...</p>}
        {error && <div className="notice notice-error">{error}</div>}

        {!loading && !error && groups.length === 0 && (
          <div className="empty-state" style={{ padding: '24px 12px' }}>
            <div className="empty-icon">
              <CreditCardIcon size={28} />
            </div>
            <h3>Nenhuma transação encontrada neste mês</h3>
            <p>
              Use os botões <strong>Anterior</strong> / <strong>Próximo</strong> ou clique em{' '}
              <strong>Ver todos</strong> para consultar outros meses deste cartão.
            </p>
          </div>
        )}

        {!loading && !error && groups.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {groups.map((group) => (
              <section key={group.monthKey} className="month-group">
                <div className="month-group-header">
                  <div>
                    <h3 className="month-group-title">{group.label}</h3>
                    <span style={{ fontSize: '0.875rem', color: 'var(--gray-600)' }}>
                      {group.transactions.length} lançamento(s)
                    </span>
                  </div>
                  <div className="month-group-stats tabular">
                    <span style={{ color: 'var(--expense)', fontWeight: 700 }}>
                      Gastos: {formatCurrency(group.expense, card.currencyCode)}
                    </span>
                    {group.income > 0 && (
                      <span style={{ color: 'var(--income)', fontWeight: 600 }}>
                        Créditos: {formatCurrency(group.income, card.currencyCode)}
                      </span>
                    )}
                  </div>
                </div>

                <div className="month-group-body">
                  <div className="tx-list">
                    {group.transactions.map((tx) => (
                      <div key={tx.id} className="tx-row">
                        <div className="tx-main">
                          <div
                            className={`tx-icon ${tx.direction === 'INCOME' ? 'income' : 'expense'}`}
                            aria-hidden="true"
                          >
                            {tx.direction === 'INCOME' ? (
                              <ArrowDownLeft size={20} />
                            ) : (
                              <ArrowUpRight size={20} />
                            )}
                          </div>
                          <div style={{ minWidth: 0 }}>
                            <p className="tx-title">
                              {tx.description}
                              {tx.installmentNumber && tx.totalInstallments && (
                                <span style={{ color: 'var(--gray-600)', fontWeight: 500 }}>
                                  {' '}
                                  · Parcela {tx.installmentNumber}/{tx.totalInstallments}
                                </span>
                              )}
                            </p>
                            <div className="tx-meta">
                              <span>{formatDate(tx.date)}</span>
                              <span className="badge badge-neutral">{tx.category}</span>
                              {tx.status === 'PENDING' && (
                                <span className="badge badge-warning">Pendente</span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="tx-right">
                          <span
                            className={`tabular ${
                              tx.direction === 'INCOME' ? 'amount-income' : 'amount-expense'
                            }`}
                          >
                            {tx.direction === 'INCOME' ? '+' : '-'}{' '}
                            {formatCurrency(tx.amount, tx.currencyCode)}
                          </span>

                          {tx.isEditable ? (
                            <button
                              type="button"
                              className="btn btn-danger-ghost"
                              onClick={() => handleDelete(tx)}
                              title="Excluir transação local"
                              aria-label={`Excluir ${tx.description}`}
                            >
                              <Trash2 size={18} />
                            </button>
                          ) : (
                            <span
                              title="Somente leitura (sincronizado via provedor)"
                              style={{ color: 'var(--gray-600)', padding: '0 6px' }}
                            >
                              <Lock size={16} />
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </section>
            ))}
          </div>
        )}

        <div className="modal-actions" style={{ justifyContent: 'space-between' }}>
          <button
            type="button"
            className="btn btn-soft btn-sm"
            onClick={() => {
              onClose();
              onOpenInFullStatement(card.id);
            }}
          >
            Abrir no Extrato completo
          </button>
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
}
