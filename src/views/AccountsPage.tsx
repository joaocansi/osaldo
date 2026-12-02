'use client';

import { useState } from 'react';
import { Landmark, Lock, Plus, Trash2, Wallet } from 'lucide-react';
import type { Account, SourceType } from '@/lib/types';
import {
  formatCurrency,
  formatDateTime,
  getAccountKindLabel,
  getProviderLabel,
} from '@/lib/format';

interface AccountsPageProps {
  accounts: Account[];
  onOpenNewAccount: () => void;
  onAddTransactionForAccount: (accountId: string) => void;
  onDeleteLocalAccount: (account: Account) => Promise<void>;
  onGoToConnections: () => void;
}

export function AccountsPage({
  accounts,
  onOpenNewAccount,
  onAddTransactionForAccount,
  onDeleteLocalAccount,
  onGoToConnections,
}: AccountsPageProps) {
  const [filter, setFilter] = useState<'ALL' | SourceType>('ALL');

  const filtered = accounts.filter((acc) => {
    if (filter === 'ALL') return true;
    return acc.sourceType === filter;
  });

  const totalFiltered = filtered.reduce((sum, acc) => sum + acc.balance, 0);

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
            Saldo exibido ({filtered.length} conta{filtered.length === 1 ? '' : 's'})
          </p>
          <p className="metric-value tabular" style={{ color: 'var(--green-900)' }}>
            {formatCurrency(totalFiltered)}
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <div className="segmented" role="tablist" aria-label="Filtrar contas por origem">
            <button
              type="button"
              className={filter === 'ALL' ? 'active' : ''}
              onClick={() => setFilter('ALL')}
            >
              Todas ({accounts.length})
            </button>
            <button
              type="button"
              className={filter === 'LOCAL' ? 'active' : ''}
              onClick={() => setFilter('LOCAL')}
            >
              Locais ({accounts.filter((a) => a.sourceType === 'LOCAL').length})
            </button>
            <button
              type="button"
              className={filter === 'PROVIDER' ? 'active' : ''}
              onClick={() => setFilter('PROVIDER')}
            >
              Provedores ({accounts.filter((a) => a.sourceType === 'PROVIDER').length})
            </button>
          </div>

          <button type="button" className="btn btn-primary" onClick={onOpenNewAccount}>
            <Plus size={20} />
            Nova conta local
          </button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="card empty-state">
          <div className="empty-icon">
            <Wallet size={30} />
          </div>
          <h3>Nenhuma conta encontrada neste filtro</h3>
          <p>
            Crie uma conta local para controlar saldo manualmente ou conecte um banco via Meu
            Pluggy para sincronizar automaticamente.
          </p>
          <div style={{ display: 'flex', gap: 12, marginTop: 8, flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-primary" onClick={onOpenNewAccount}>
              <Plus size={18} />
              Criar conta local
            </button>
            <button type="button" className="btn btn-secondary" onClick={onGoToConnections}>
              <Landmark size={18} />
              Conectar banco
            </button>
          </div>
        </div>
      ) : (
        <div className="grid-2">
          {filtered.map((acc) => {
            const isLocal = acc.sourceType === 'LOCAL';
            return (
              <article
                key={acc.id}
                className="card"
                style={{ display: 'flex', flexDirection: 'column', gap: 16 }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    gap: 12,
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <span className={`badge ${isLocal ? 'badge-local' : 'badge-provider'}`}>
                        {isLocal ? 'Conta Local' : getProviderLabel(acc.provider)}
                      </span>
                      <span className="badge badge-neutral">{getAccountKindLabel(acc.kind)}</span>
                    </div>
                    <h3
                      style={{
                        margin: '10px 0 2px',
                        fontSize: '1.25rem',
                        color: 'var(--green-900)',
                      }}
                    >
                      {acc.name}
                    </h3>
                    <p style={{ margin: 0, color: 'var(--gray-600)', fontSize: '0.95rem' }}>
                      {acc.institutionName}
                      {acc.maskedNumber ? ` · Conta ${acc.maskedNumber}` : ''}
                    </p>
                  </div>

                  {isLocal && (
                    <button
                      type="button"
                      className="btn btn-danger-ghost"
                      onClick={() => onDeleteLocalAccount(acc)}
                      title="Excluir conta local"
                      aria-label={`Excluir conta ${acc.name}`}
                    >
                      <Trash2 size={18} />
                    </button>
                  )}
                </div>

                <div
                  style={{
                    background: isLocal ? 'var(--beige-50)' : 'var(--green-50)',
                    border: `1px solid ${isLocal ? 'var(--beige-200)' : 'var(--green-200)'}`,
                    borderRadius: 'var(--radius-sm)',
                    padding: '16px 18px',
                  }}
                >
                  <div style={{ fontSize: '0.9rem', color: 'var(--gray-600)', marginBottom: 4 }}>
                    Saldo atual
                  </div>
                  <div
                    className="tabular"
                    style={{
                      fontSize: '1.7rem',
                      fontWeight: 700,
                      color: acc.balance < 0 ? 'var(--expense)' : 'var(--green-900)',
                    }}
                  >
                    {formatCurrency(acc.balance, acc.currencyCode)}
                  </div>
                </div>

                {isLocal ? (
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                    <span style={{ fontSize: '0.9rem', color: 'var(--gray-600)' }}>
                      Aceita lançamentos manuais
                    </span>
                    <button
                      type="button"
                      className="btn btn-soft btn-sm"
                      onClick={() => onAddTransactionForAccount(acc.id)}
                    >
                      <Plus size={18} />
                      Lançar transação
                    </button>
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <div className="readonly-pill">
                      <Lock size={16} style={{ flexShrink: 0 }} />
                      Sincronizado automaticamente · Lançamentos manuais bloqueados
                    </div>
                    <span style={{ fontSize: '0.875rem', color: 'var(--gray-600)' }}>
                      Última atualização: {formatDateTime(acc.lastSyncedAt)}
                    </span>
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
