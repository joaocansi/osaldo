'use client';

import { useState } from 'react';
import {
  CreditCard as CreditCardIcon,
  Landmark,
  List,
  Lock,
  Plus,
  ReceiptText,
  Trash2,
} from 'lucide-react';
import type { CreditCard, SourceType } from '@/lib/types';
import {
  formatCurrency,
  formatDate,
  formatDateTime,
  getCardBrandLabel,
  getProviderLabel,
} from '@/lib/format';

interface CardsPageProps {
  cards: CreditCard[];
  onOpenNewCard: () => void;
  onAddTransactionForCard: (cardId: string) => void;
  onViewTransactions: (card: CreditCard) => void;
  onViewBills: (card: CreditCard) => void;
  onDeleteLocalCard: (card: CreditCard) => Promise<void>;
  onGoToConnections: () => void;
}

export function CardsPage({
  cards,
  onOpenNewCard,
  onAddTransactionForCard,
  onViewTransactions,
  onViewBills,
  onDeleteLocalCard,
  onGoToConnections,
}: CardsPageProps) {
  const [filter, setFilter] = useState<'ALL' | SourceType>('ALL');

  const filtered = cards.filter((c) => {
    if (filter === 'ALL') return true;
    return c.sourceType === filter;
  });

  const totalDebt = filtered.reduce((sum, c) => sum + c.currentBalance, 0);
  const totalLimit = filtered.reduce((sum, c) => sum + c.creditLimit, 0);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      <div
        className="card"
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 16,
          flexWrap: 'wrap',
        }}
      >
        <div>
          <p className="metric-label" style={{ marginBottom: 4 }}>
            Fatura somada ({filtered.length} cartão{filtered.length === 1 ? '' : 'ões'})
          </p>
          <p className="metric-value tabular" style={{ color: 'var(--green-900)' }}>
            {formatCurrency(totalDebt)}{' '}
            <span style={{ fontSize: '1rem', fontWeight: 500, color: 'var(--gray-600)' }}>
              de {formatCurrency(totalLimit)} de limite
            </span>
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <div className="segmented" role="tablist" aria-label="Filtrar cartões por origem">
            <button
              type="button"
              className={filter === 'ALL' ? 'active' : ''}
              onClick={() => setFilter('ALL')}
            >
              Todos ({cards.length})
            </button>
            <button
              type="button"
              className={filter === 'LOCAL' ? 'active' : ''}
              onClick={() => setFilter('LOCAL')}
            >
              Locais ({cards.filter((c) => c.sourceType === 'LOCAL').length})
            </button>
            <button
              type="button"
              className={filter === 'PROVIDER' ? 'active' : ''}
              onClick={() => setFilter('PROVIDER')}
            >
              Provedores ({cards.filter((c) => c.sourceType === 'PROVIDER').length})
            </button>
          </div>

          <button type="button" className="btn btn-primary" onClick={onOpenNewCard}>
            <Plus size={20} />
            Novo cartão local
          </button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="card empty-state">
          <div className="empty-icon">
            <CreditCardIcon size={30} />
          </div>
          <h3>Nenhum cartão cadastrado neste filtro</h3>
          <p>
            Adicione um cartão local para lançar compras manualmente ou conecte seu banco pelo Meu
            Pluggy para importar cartões, faturas e compras automaticamente.
          </p>
          <div style={{ display: 'flex', gap: 12, marginTop: 8, flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-primary" onClick={onOpenNewCard}>
              <Plus size={18} />
              Criar cartão local
            </button>
            <button type="button" className="btn btn-secondary" onClick={onGoToConnections}>
              <Landmark size={18} />
              Conectar banco
            </button>
          </div>
        </div>
      ) : (
        <div className="grid-2">
          {filtered.map((card) => {
            const isLocal = card.sourceType === 'LOCAL';
            const usagePercent =
              card.creditLimit > 0
                ? Math.min(100, Math.round((card.currentBalance / card.creditLimit) * 100))
                : 0;

            return (
              <article key={card.id} className="card credit-card-item">
                <div className={`credit-card-banner ${isLocal ? 'local' : 'provider'}`}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 10,
                      flexWrap: 'wrap',
                    }}
                  >
                    <span
                      className="badge"
                      style={
                        isLocal
                          ? { background: 'var(--white)', color: 'var(--green-900)' }
                          : { background: 'rgba(255,255,255,0.18)', color: 'var(--white)' }
                      }
                    >
                      {isLocal ? 'Cartão Local' : getProviderLabel(card.provider)}
                    </span>
                    <span style={{ fontWeight: 600, fontSize: '0.95rem', opacity: 0.9 }}>
                      {getCardBrandLabel(card.brand)}
                      {card.lastFourDigits ? ` · •••• ${card.lastFourDigits}` : ''}
                    </span>
                  </div>

                  <div>
                    <h3 style={{ margin: '0 0 2px', fontSize: '1.3rem' }}>{card.name}</h3>
                    <p style={{ margin: 0, opacity: 0.85, fontSize: '0.95rem' }}>
                      {card.institutionName}
                      {card.level ? ` · ${card.level}` : ''}
                    </p>
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'flex-end',
                      gap: 12,
                      flexWrap: 'wrap',
                    }}
                  >
                    <div>
                      <div style={{ fontSize: '0.875rem', opacity: 0.85 }}>Fatura atual</div>
                      <div className="tabular" style={{ fontSize: '1.7rem', fontWeight: 700 }}>
                        {formatCurrency(card.currentBalance, card.currencyCode)}
                      </div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontSize: '0.875rem', opacity: 0.85 }}>Limite disponível</div>
                      <div className="tabular" style={{ fontSize: '1.15rem', fontWeight: 600 }}>
                        {formatCurrency(card.availableLimit, card.currencyCode)}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Barra de utilização do limite */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: '0.925rem',
                      color: 'var(--gray-600)',
                    }}
                  >
                    <span>Uso do limite ({usagePercent}%)</span>
                    <span className="tabular">
                      Limite total: {formatCurrency(card.creditLimit, card.currencyCode)}
                    </span>
                  </div>
                  <div className="progress-track">
                    <div
                      className={`progress-fill ${usagePercent >= 80 ? 'high' : ''}`}
                      style={{ width: `${usagePercent}%` }}
                    />
                  </div>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: '0.9rem',
                      color: 'var(--gray-600)',
                      flexWrap: 'wrap',
                      gap: 8,
                    }}
                  >
                    <span>
                      {card.balanceCloseDate
                        ? `Fechamento: ${formatDate(card.balanceCloseDate)}`
                        : card.closingDay
                          ? `Fecha todo dia ${card.closingDay}`
                          : 'Fechamento não informado'}
                    </span>
                    <span>
                      {card.balanceDueDate
                        ? `Vencimento: ${formatDate(card.balanceDueDate)}`
                        : card.dueDay
                          ? `Vence todo dia ${card.dueDay}`
                          : 'Vencimento não informado'}
                    </span>
                  </div>
                </div>

                {/* Ações do cartão — ver transações disponível em TODOS os cartões; lançar compra APENAS em locais */}
                {isLocal ? (
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 10,
                      flexWrap: 'wrap',
                    }}
                  >
                    <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => onViewTransactions(card)}
                      >
                        <List size={18} />
                        Ver transações
                      </button>
                      <button
                        type="button"
                        className="btn btn-soft btn-sm"
                        onClick={() => onAddTransactionForCard(card.id)}
                      >
                        <Plus size={18} />
                        Lançar compra
                      </button>
                    </div>
                    <button
                      type="button"
                      className="btn btn-danger-ghost"
                      onClick={() => onDeleteLocalCard(card)}
                      aria-label={`Excluir cartão ${card.name}`}
                    >
                      <Trash2 size={18} />
                      Excluir
                    </button>
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <div className="readonly-pill">
                      <Lock size={16} style={{ flexShrink: 0 }} />
                      Cartão sincronizado ({getProviderLabel(card.provider)}) · Lançamento manual
                      desativado
                    </div>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 10,
                        flexWrap: 'wrap',
                      }}
                    >
                      <span style={{ fontSize: '0.875rem', color: 'var(--gray-600)' }}>
                        Atualizado: {formatDateTime(card.lastSyncedAt)}
                      </span>
                      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => onViewTransactions(card)}
                        >
                          <List size={18} />
                          Ver transações
                        </button>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => onViewBills(card)}
                        >
                          <ReceiptText size={18} />
                          Ver faturas
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
