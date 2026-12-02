'use client';

import {
  ArrowDownLeft,
  ArrowUpRight,
  Building2,
  CreditCard as CreditCardIcon,
  Landmark,
  Plus,
  Sparkles,
  Wallet,
} from 'lucide-react';
import type { DashboardSummary, ProviderInfo } from '@/lib/types';
import { MonthNavigator } from '@/components/MonthNavigator';
import { formatCurrency, formatDate, formatMonthLabel, getProviderLabel } from '@/lib/format';

interface OverviewPageProps {
  summary: DashboardSummary | null;
  providers: ProviderInfo[];
  selectedMonth: string;
  availableMonths: string[];
  onChangeMonth: (month: string) => void;
  onOpenNewTransaction: () => void;
  onGoToConnections: () => void;
  onGoToTransactions: () => void;
  onSeedDemo: () => Promise<void>;
  seeding: boolean;
}

export function OverviewPage({
  summary,
  providers,
  selectedMonth,
  availableMonths,
  onChangeMonth,
  onOpenNewTransaction,
  onGoToConnections,
  onGoToTransactions,
  onSeedDemo,
  seeding,
}: OverviewPageProps) {
  if (!summary) {
    return (
      <div className="card">
        <p style={{ margin: 0 }}>Carregando sua visão financeira...</p>
      </div>
    );
  }

  const isEmpty =
    summary.accountsCount === 0 &&
    summary.cardsCount === 0 &&
    summary.activeConnectionsCount === 0;

  const pluggyConfigured = providers.some((p) => p.key === 'pluggy' && p.configured);
  const monthLabel = formatMonthLabel(selectedMonth);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      {!isEmpty && (
        <MonthNavigator
          selectedMonth={selectedMonth}
          availableMonths={availableMonths}
          label="Mês da visão geral"
          onChange={onChangeMonth}
        />
      )}

      {isEmpty && (
        <section className="card-beige" aria-label="Primeiros passos">
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 20,
              flexWrap: 'wrap',
            }}
          >
            <div style={{ maxWidth: 680 }}>
              <span className="badge badge-provider" style={{ marginBottom: 12 }}>
                <Sparkles size={16} /> Bem-vindo ao Verda Finanças
              </span>
              <h2
                style={{
                  fontFamily: 'var(--font-display)',
                  fontSize: '1.6rem',
                  color: 'var(--green-900)',
                  margin: '0 0 8px',
                }}
              >
                Unifique suas contas locais e seus bancos em um só lugar
              </h2>
              <p style={{ margin: 0, color: 'var(--gray-600)', fontSize: '1rem' }}>
                Você pode conectar seus bancos automaticamente pelo <strong>Meu Pluggy</strong> ou
                criar contas e cartões locais para controlar dinheiro, reservas e gastos manuais.
              </p>
            </div>
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
              <button type="button" className="btn btn-primary" onClick={onGoToConnections}>
                <Landmark size={20} />
                Conectar banco
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={onSeedDemo}
                disabled={seeding}
              >
                <Sparkles size={20} />
                {seeding ? 'Criando exemplo...' : 'Carregar exemplo local'}
              </button>
            </div>
          </div>
        </section>
      )}

      {/* KPIs Principais */}
      <section className="grid-metrics" aria-label="Resumo financeiro">
        <article className="card-highlight">
          <p className="metric-label">
            <Wallet size={20} /> Saldo total consolidado
          </p>
          <p className="metric-value tabular">{formatCurrency(summary.totalBalance)}</p>
          <p className="metric-meta tabular">
            Local: {formatCurrency(summary.localBalance)} · Bancos:{' '}
            {formatCurrency(summary.providerBalance)}
          </p>
        </article>

        <article className="card">
          <p className="metric-label">
            <CreditCardIcon size={20} color="var(--green-800)" /> Faturas em cartões
          </p>
          <p className="metric-value tabular" style={{ color: 'var(--green-900)' }}>
            {formatCurrency(summary.totalCardDebt)}
          </p>
          <p className="metric-meta tabular">
            Limite disponível: {formatCurrency(summary.totalCardAvailableLimit)}
          </p>
        </article>

        <article className="card">
          <p className="metric-label">
            <ArrowDownLeft size={20} color="var(--income)" /> Entradas em {monthLabel}
          </p>
          <p className="metric-value tabular" style={{ color: 'var(--income)' }}>
            {formatCurrency(summary.monthlyIncome)}
          </p>
          <p className="metric-meta">
            {summary.accountsCount} conta(s) · {summary.cardsCount} cartão(ões)
          </p>
        </article>

        <article className="card">
          <p className="metric-label">
            <ArrowUpRight size={20} color="var(--expense)" /> Saídas em {monthLabel}
          </p>
          <p className="metric-value tabular" style={{ color: 'var(--expense)' }}>
            {formatCurrency(summary.monthlyExpense)}
          </p>
          <p className="metric-meta tabular">
            Balanço do mês:{' '}
            <strong style={{ color: summary.monthlyNet >= 0 ? 'var(--income)' : 'var(--expense)' }}>
              {summary.monthlyNet >= 0 ? '+' : ''}
              {formatCurrency(summary.monthlyNet)}
            </strong>
          </p>
        </article>
      </section>

      {/* Bloco Principal: Movimentações do Mês + Categorias */}
      <section className="grid-dashboard">
        <article className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Movimentações de {monthLabel}</h2>
              <p className="card-subtitle">
                Extrato combinado de contas locais, bancos e cartões de crédito
              </p>
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              <button type="button" className="btn btn-soft btn-sm" onClick={onOpenNewTransaction}>
                <Plus size={18} />
                Lançar local
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={onGoToTransactions}
              >
                Ver extrato do mês
              </button>
            </div>
          </div>

          {summary.recentTransactions.length === 0 ? (
            <div className="empty-state" style={{ padding: '28px 12px' }}>
              <p>Nenhuma movimentação registrada em {monthLabel}.</p>
            </div>
          ) : (
            <div className="tx-list">
              {summary.recentTransactions.map((tx) => (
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
                      <p className="tx-title">{tx.description}</p>
                      <div className="tx-meta">
                        <span>{formatDate(tx.date)}</span>
                        <span>·</span>
                        <span>
                          {tx.targetType === 'CARD' ? 'Cartão: ' : ''}
                          {tx.targetName}
                        </span>
                        <span
                          className={`badge ${
                            tx.sourceType === 'LOCAL' ? 'badge-local' : 'badge-provider'
                          }`}
                        >
                          {tx.sourceType === 'LOCAL' ? 'Local' : getProviderLabel(tx.provider)}
                        </span>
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
                  </div>
                </div>
              ))}
            </div>
          )}
        </article>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <article className="card">
            <div className="card-header">
              <div>
                <h2 className="card-title">Gastos por categoria ({monthLabel})</h2>
                <p className="card-subtitle">Onde seu dinheiro mais foi aplicado neste mês</p>
              </div>
            </div>

            {summary.topExpenseCategories.length === 0 ? (
              <p style={{ color: 'var(--gray-600)', margin: 0 }}>
                Ainda não há despesas em {monthLabel} para exibir o comparativo por categoria.
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                {summary.topExpenseCategories.map((cat) => (
                  <div key={cat.category} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'baseline',
                        gap: 12,
                      }}
                    >
                      <span style={{ fontWeight: 600, color: 'var(--ink)' }}>
                        {cat.category}{' '}
                        <span style={{ color: 'var(--gray-600)', fontWeight: 400 }}>
                          ({cat.count})
                        </span>
                      </span>
                      <span className="tabular" style={{ fontWeight: 700, color: 'var(--green-900)' }}>
                        {formatCurrency(cat.total)} · {cat.percentage}%
                      </span>
                    </div>
                    <div className="progress-track">
                      <div
                        className="progress-fill"
                        style={{ width: `${Math.max(4, cat.percentage)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </article>

          <article className="card-beige">
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 14 }}>
              <div
                style={{
                  width: 46,
                  height: 46,
                  borderRadius: 12,
                  background: 'var(--green-800)',
                  color: 'var(--white)',
                  display: 'grid',
                  placeItems: 'center',
                  flexShrink: 0,
                }}
              >
                <Building2 size={22} />
              </div>
              <div style={{ flex: 1 }}>
                <h3 className="card-title" style={{ marginBottom: 6 }}>
                  Integração Open Finance
                </h3>
                <p style={{ margin: '0 0 14px', color: 'var(--gray-600)', fontSize: '0.95rem' }}>
                  {summary.activeConnectionsCount > 0
                    ? `Você possui ${summary.activeConnectionsCount} conexão(ões) bancária(s) ativa(s) sincronizadas.`
                    : pluggyConfigured
                      ? 'As credenciais do Meu Pluggy estão prontas. Conecte seu primeiro banco direto pelo site.'
                      : 'Configure as credenciais do Meu Pluggy no arquivo .env para conectar seus bancos direto pelo site.'}
                </p>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={onGoToConnections}
                >
                  Gerenciar conexões
                </button>
              </div>
            </div>
          </article>
        </div>
      </section>
    </div>
  );
}
