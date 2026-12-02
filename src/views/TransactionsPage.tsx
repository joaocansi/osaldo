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
  Wallet,
} from 'lucide-react';
import type {
  Account,
  CreditCard,
  SourceType,
  Transaction,
  TransactionDirection,
  TransactionTargetType,
} from '@/lib/types';
import { MonthNavigator } from '@/components/MonthNavigator';
import {
  formatCurrency,
  formatDate,
  getMonthKeyFromDate,
  getProviderLabel,
  groupTransactionsByMonth,
} from '@/lib/format';

interface TransactionsPageProps {
  transactions: Transaction[];
  accounts: Account[];
  cards: CreditCard[];
  selectedMonth: string;
  availableMonths: string[];
  initialTargetFilter?: string;
  onChangeMonth: (month: string) => void;
  onClearInitialTargetFilter?: () => void;
  onOpenNewTransaction: () => void;
  onDeleteLocalTransaction: (tx: Transaction) => Promise<void>;
}

export function TransactionsPage({
  transactions,
  accounts,
  cards,
  selectedMonth,
  availableMonths,
  initialTargetFilter,
  onChangeMonth,
  onClearInitialTargetFilter,
  onOpenNewTransaction,
  onDeleteLocalTransaction,
}: TransactionsPageProps) {
  const [search, setSearch] = useState('');
  const [sourceFilter, setSourceFilter] = useState<'ALL' | SourceType>('ALL');
  const [targetTypeFilter, setTargetTypeFilter] = useState<'ALL' | TransactionTargetType>('ALL');
  const [directionFilter, setDirectionFilter] = useState<'ALL' | TransactionDirection>('ALL');
  const [targetFilter, setTargetFilter] = useState(initialTargetFilter || 'ALL');

  useEffect(() => {
    if (initialTargetFilter) {
      setTargetFilter(initialTargetFilter);
      if (initialTargetFilter.startsWith('CARD:')) {
        setTargetTypeFilter('CARD');
      } else if (initialTargetFilter.startsWith('ACCOUNT:')) {
        setTargetTypeFilter('ACCOUNT');
      }
      onClearInitialTargetFilter?.();
    }
  }, [initialTargetFilter, onClearInitialTargetFilter]);

  const filtered = useMemo(() => {
    return transactions.filter((tx) => {
      if (selectedMonth !== 'ALL' && getMonthKeyFromDate(tx.date) !== selectedMonth) {
        return false;
      }
      if (sourceFilter !== 'ALL' && tx.sourceType !== sourceFilter) return false;
      if (targetTypeFilter !== 'ALL' && tx.targetType !== targetTypeFilter) return false;
      if (directionFilter !== 'ALL' && tx.direction !== directionFilter) return false;
      if (targetFilter !== 'ALL' && `${tx.targetType}:${tx.targetId}` !== targetFilter) {
        return false;
      }
      if (search.trim()) {
        const term = search.trim().toLowerCase();
        const hay =
          `${tx.description} ${tx.category} ${tx.targetName} ${tx.institutionName} ${tx.paymentMethod ?? ''}`.toLowerCase();
        if (!hay.includes(term)) return false;
      }
      return true;
    });
  }, [
    transactions,
    selectedMonth,
    sourceFilter,
    targetTypeFilter,
    directionFilter,
    targetFilter,
    search,
  ]);

  const groups = useMemo(() => groupTransactionsByMonth(filtered), [filtered]);

  const totalIncome = filtered
    .filter((t) => t.direction === 'INCOME')
    .reduce((sum, t) => sum + t.amount, 0);
  const totalExpense = filtered
    .filter((t) => t.direction === 'EXPENSE')
    .reduce((sum, t) => sum + t.amount, 0);

  function handleChangeTargetType(next: 'ALL' | TransactionTargetType) {
    setTargetTypeFilter(next);
    if (next !== 'ALL' && targetFilter !== 'ALL' && !targetFilter.startsWith(`${next}:`)) {
      setTargetFilter('ALL');
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Navegador Mensal */}
      <MonthNavigator
        selectedMonth={selectedMonth}
        availableMonths={availableMonths}
        allowAll
        label="Organizar extrato por mês"
        onChange={onChangeMonth}
      />

      {/* Abas rápidas: Todos / Contas / Cartões de Crédito */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 12,
          flexWrap: 'wrap',
        }}
      >
        <div className="segmented" role="tablist" aria-label="Filtrar por tipo de produto">
          <button
            type="button"
            className={targetTypeFilter === 'ALL' ? 'active' : ''}
            onClick={() => handleChangeTargetType('ALL')}
          >
            Tudo
          </button>
          <button
            type="button"
            className={targetTypeFilter === 'ACCOUNT' ? 'active' : ''}
            onClick={() => handleChangeTargetType('ACCOUNT')}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <Wallet size={16} /> Contas bancárias
            </span>
          </button>
          <button
            type="button"
            className={targetTypeFilter === 'CARD' ? 'active' : ''}
            onClick={() => handleChangeTargetType('CARD')}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <CreditCardIcon size={16} /> Cartões de crédito
            </span>
          </button>
        </div>

        <button type="button" className="btn btn-primary" onClick={onOpenNewTransaction}>
          <Plus size={20} />
          Nova transação local
        </button>
      </div>

      {/* Barra de Filtros */}
      <div className="filters-bar">
        <div className="field" style={{ flex: 2, minWidth: 230 }}>
          <label htmlFor="tx-search">Buscar descrição, categoria ou método</label>
          <div style={{ position: 'relative' }}>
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
              id="tx-search"
              className="input"
              style={{ paddingLeft: 42 }}
              type="text"
              placeholder="Ex.: PIX, Supermercado, Farmácia..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        <div className="field">
          <label htmlFor="tx-source-filter">Origem</label>
          <select
            id="tx-source-filter"
            className="select"
            value={sourceFilter}
            onChange={(e) => setSourceFilter(e.target.value as 'ALL' | SourceType)}
          >
            <option value="ALL">Todas as origens</option>
            <option value="LOCAL">Somente Locais</option>
            <option value="PROVIDER">Somente Provedores</option>
          </select>
        </div>

        <div className="field">
          <label htmlFor="tx-dir-filter">Tipo</label>
          <select
            id="tx-dir-filter"
            className="select"
            value={directionFilter}
            onChange={(e) => setDirectionFilter(e.target.value as 'ALL' | TransactionDirection)}
          >
            <option value="ALL">Entradas e Saídas</option>
            <option value="INCOME">Somente Entradas</option>
            <option value="EXPENSE">Somente Saídas</option>
          </select>
        </div>

        <div className="field">
          <label htmlFor="tx-target-filter">Conta ou Cartão específico</label>
          <select
            id="tx-target-filter"
            className="select"
            value={targetFilter}
            onChange={(e) => {
              const val = e.target.value;
              setTargetFilter(val);
              if (val.startsWith('CARD:')) setTargetTypeFilter('CARD');
              else if (val.startsWith('ACCOUNT:')) setTargetTypeFilter('ACCOUNT');
            }}
          >
            <option value="ALL">Todos</option>
            {accounts.length > 0 && (
              <optgroup label="Contas">
                {accounts.map((a) => (
                  <option key={a.id} value={`ACCOUNT:${a.id}`}>
                    {a.name} ({a.sourceType === 'LOCAL' ? 'Local' : getProviderLabel(a.provider)})
                  </option>
                ))}
              </optgroup>
            )}
            {cards.length > 0 && (
              <optgroup label="Cartões de Crédito">
                {cards.map((c) => (
                  <option key={c.id} value={`CARD:${c.id}`}>
                    {c.name} ({c.sourceType === 'LOCAL' ? 'Local' : getProviderLabel(c.provider)})
                  </option>
                ))}
              </optgroup>
            )}
          </select>
        </div>
      </div>

      {/* Resumo do Filtro */}
      <div className="grid-3">
        <div className="card" style={{ padding: 18 }}>
          <div style={{ fontSize: '0.9rem', color: 'var(--gray-600)' }}>Movimentações no filtro</div>
          <div className="tabular" style={{ fontSize: '1.4rem', fontWeight: 700, color: 'var(--green-900)' }}>
            {filtered.length}
          </div>
        </div>
        <div className="card" style={{ padding: 18 }}>
          <div style={{ fontSize: '0.9rem', color: 'var(--gray-600)' }}>Total de entradas</div>
          <div className="tabular" style={{ fontSize: '1.4rem', fontWeight: 700, color: 'var(--income)' }}>
            + {formatCurrency(totalIncome)}
          </div>
        </div>
        <div className="card" style={{ padding: 18 }}>
          <div style={{ fontSize: '0.9rem', color: 'var(--gray-600)' }}>Total de saídas</div>
          <div className="tabular" style={{ fontSize: '1.4rem', fontWeight: 700, color: 'var(--expense)' }}>
            - {formatCurrency(totalExpense)}
          </div>
        </div>
      </div>

      {/* Transações Agrupadas por Mês */}
      {groups.length === 0 ? (
        <div className="card empty-state">
          <h3>Nenhuma transação encontrada neste período</h3>
          <p>
            Use os botões <strong>Anterior</strong> / <strong>Próximo</strong> ou selecione{' '}
            <strong>Todos os meses</strong> acima para visualizar outros meses.
          </p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          {groups.map((group) => {
            const net = group.income - group.expense;
            return (
              <section key={group.monthKey} className="month-group">
                <header className="month-group-header">
                  <div>
                    <h2 className="month-group-title">{group.label}</h2>
                    <span style={{ fontSize: '0.9rem', color: 'var(--gray-600)' }}>
                      {group.transactions.length} movimentação
                      {group.transactions.length === 1 ? '' : 'ões'}
                    </span>
                  </div>
                  <div className="month-group-stats tabular">
                    <span style={{ color: 'var(--income)', fontWeight: 600 }}>
                      Entradas: +{formatCurrency(group.income)}
                    </span>
                    <span style={{ color: 'var(--expense)', fontWeight: 600 }}>
                      Saídas: -{formatCurrency(group.expense)}
                    </span>
                    <span
                      style={{
                        fontWeight: 700,
                        color: net >= 0 ? 'var(--green-900)' : 'var(--expense)',
                      }}
                    >
                      Saldo: {net >= 0 ? '+' : ''}
                      {formatCurrency(net)}
                    </span>
                  </div>
                </header>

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
                              <span>·</span>
                              <span>
                                {tx.targetType === 'CARD' ? 'Cartão: ' : 'Conta: '}
                                <strong>{tx.targetName}</strong>
                              </span>
                              <span className="badge badge-neutral">{tx.category}</span>
                              {tx.paymentMethod && tx.paymentMethod !== 'OUTROS' && (
                                <span className="badge badge-neutral">{tx.paymentMethod}</span>
                              )}
                              <span
                                className={`badge ${
                                  tx.sourceType === 'LOCAL' ? 'badge-local' : 'badge-provider'
                                }`}
                              >
                                {tx.sourceType === 'LOCAL' ? 'Local' : getProviderLabel(tx.provider)}
                              </span>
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
                              onClick={() => onDeleteLocalTransaction(tx)}
                              title="Excluir transação local"
                              aria-label={`Excluir transação ${tx.description}`}
                            >
                              <Trash2 size={18} />
                            </button>
                          ) : (
                            <span
                              title="Transação sincronizada via provedor (somente leitura)"
                              style={{ color: 'var(--gray-600)', padding: '0 8px' }}
                            >
                              <Lock size={17} />
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
