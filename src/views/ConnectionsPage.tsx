'use client';

import { useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Landmark,
  Link2,
  Layers,
  RefreshCw,
  ShieldCheck,
  Trash2,
  Wrench,
} from 'lucide-react';
import type { ProviderConnection, ProviderInfo } from '@/lib/types';
import { formatDateTime, getConnectionStatusInfo, getProviderLabel } from '@/lib/format';

interface ConnectionsPageProps {
  providers: ProviderInfo[];
  connections: ProviderConnection[];
  busyConnectionId: string | null;
  launchingProvider: string | null;
  onStartConnectWidget: (providerKey: string, connectionId?: string) => Promise<void>;
  onImportExistingItem: (providerKey: string, externalConnectionId: string) => Promise<void>;
  onSyncConnection: (connectionId: string, triggerRefresh: boolean) => Promise<void>;
  onDeleteConnection: (connection: ProviderConnection) => Promise<void>;
}

export function ConnectionsPage({
  providers,
  connections,
  busyConnectionId,
  launchingProvider,
  onStartConnectWidget,
  onImportExistingItem,
  onSyncConnection,
  onDeleteConnection,
}: ConnectionsPageProps) {
  const [manualItemId, setManualItemId] = useState('');
  const [importing, setImporting] = useState(false);

  const primaryProvider = providers.find((p) => p.key === 'pluggy') ?? providers[0];

  async function handleImport(e: FormEvent) {
    e.preventDefault();
    if (!primaryProvider || !manualItemId.trim()) return;
    setImporting(true);
    try {
      await onImportExistingItem(primaryProvider.key, manualItemId.trim());
      setManualItemId('');
    } finally {
      setImporting(false);
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      {/* Provedores Disponíveis (Arquitetura Extensível) */}
      <section className="grid-2" aria-label="Provedores financeiros">
        {providers.map((provider) => (
          <article
            key={provider.key}
            className="card"
            style={{ display: 'flex', flexDirection: 'column', gap: 16 }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div
                  style={{
                    width: 48,
                    height: 48,
                    borderRadius: 14,
                    background: 'var(--green-800)',
                    color: 'var(--white)',
                    display: 'grid',
                    placeItems: 'center',
                  }}
                >
                  <Landmark size={24} />
                </div>
                <div>
                  <h2 className="card-title">{provider.displayName}</h2>
                  <span style={{ fontSize: '0.875rem', color: 'var(--gray-600)' }}>
                    Provedor ativo · Open Finance
                  </span>
                </div>
              </div>
              <span className={`badge ${provider.configured ? 'badge-success' : 'badge-warning'}`}>
                {provider.configured ? (
                  <>
                    <CheckCircle2 size={15} /> Credenciais prontas
                  </>
                ) : (
                  <>
                    <AlertTriangle size={15} /> Aguardando .env
                  </>
                )}
              </span>
            </div>

            <p style={{ margin: 0, color: 'var(--gray-600)' }}>{provider.description}</p>

            {!provider.configured && (
              <div className="notice notice-warning">
                <Wrench size={20} style={{ flexShrink: 0, marginTop: 2 }} />
                <div>
                  <strong>Configuração necessária:</strong> {provider.configurationHint} Após salvar o
                  arquivo <code>.env.local</code> na raiz do projeto, reinicie o servidor e recarregue
                  esta página.
                </div>
              </div>
            )}

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 'auto' }}>
              <button
                type="button"
                className="btn btn-primary"
                disabled={!provider.configured || launchingProvider === provider.key}
                onClick={() => onStartConnectWidget(provider.key)}
              >
                <Link2 size={20} />
                {launchingProvider === provider.key
                  ? 'Abrindo widget seguro...'
                  : 'Conectar banco pelo site'}
              </button>
            </div>
          </article>
        ))}

        {/* Card demonstrando a extensibilidade para futuros provedores */}
        <article
          className="card-beige"
          style={{ display: 'flex', flexDirection: 'column', gap: 14, justifyContent: 'space-between' }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
              <div
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: 14,
                  background: 'var(--white)',
                  border: '1px solid var(--beige-300)',
                  color: 'var(--green-800)',
                  display: 'grid',
                  placeItems: 'center',
                }}
              >
                <Layers size={24} />
              </div>
              <div>
                <h2 className="card-title">Pronto para novos provedores</h2>
                <span style={{ fontSize: '0.875rem', color: 'var(--gray-600)' }}>
                  Arquitetura desacoplada por adaptadores
                </span>
              </div>
            </div>
            <p style={{ margin: 0, color: 'var(--gray-600)' }}>
              Todo o contrato de contas, cartões, faturas e transações é padronizado no backend. No
              futuro, você poderá integrar outros provedores (como Belvo, Klavi ou Open Finance
              direto) sem alterar a interface do usuário.
            </p>
          </div>
          <div className="notice notice-info" style={{ padding: '12px 14px' }}>
            <ShieldCheck size={18} style={{ flexShrink: 0, marginTop: 2 }} />
            <span>
              Contas e cartões de qualquer provedor são sempre protegidos contra lançamentos manuais.
            </span>
          </div>
        </article>
      </section>

      {/* Importação opcional de Item ID já existente no Meu Pluggy */}
      {primaryProvider && (
        <section className="card">
          <div className="card-header" style={{ marginBottom: 12 }}>
            <div>
              <h2 className="card-title">Já conectou um banco no portal Meu Pluggy?</h2>
              <p className="card-subtitle">
                Se você já autorizou uma conta em <strong>meu.pluggy.ai</strong>, cole o{' '}
                <strong>Item ID</strong> abaixo para importar contas, cartões e transações direto
                para cá.
              </p>
            </div>
          </div>

          <form
            onSubmit={handleImport}
            style={{ display: 'flex', gap: 12, alignItems: 'flex-end', flexWrap: 'wrap' }}
          >
            <div className="field" style={{ maxWidth: 520 }}>
              <label htmlFor="manual-item-id">Item ID do Meu Pluggy</label>
              <input
                id="manual-item-id"
                className="input"
                type="text"
                placeholder="Ex.: 1b0f3cd5-c902-4836-b68b-04cbd847f99a"
                value={manualItemId}
                onChange={(e) => setManualItemId(e.target.value)}
                disabled={!primaryProvider.configured || importing}
              />
            </div>
            <button
              type="submit"
              className="btn btn-secondary"
              disabled={!primaryProvider.configured || importing || !manualItemId.trim()}
            >
              <RefreshCw size={18} />
              {importing ? 'Importando...' : 'Importar e sincronizar'}
            </button>
          </form>
        </section>
      )}

      {/* Lista de Bancos Conectados */}
      <section className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">Bancos conectados ({connections.length})</h2>
            <p className="card-subtitle">
              Acompanhe o estado de sincronização das suas instituições financeiras
            </p>
          </div>
        </div>

        {connections.length === 0 ? (
          <div className="empty-state" style={{ padding: '32px 16px' }}>
            <div className="empty-icon">
              <Landmark size={30} />
            </div>
            <h3>Nenhum banco conectado ainda</h3>
            <p>
              Clique em <strong>Conectar banco pelo site</strong> acima para abrir o widget seguro
              da Pluggy e importar suas contas e cartões.
            </p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {connections.map((conn) => {
              const statusInfo = getConnectionStatusInfo(conn.status);
              const isBusy = busyConnectionId === conn.id;

              return (
                <article
                  key={conn.id}
                  className="card-beige"
                  style={{
                    padding: 20,
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 16,
                    flexWrap: 'wrap',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                    {conn.institutionLogoUrl ? (
                      <img
                        src={conn.institutionLogoUrl}
                        alt={conn.institutionName}
                        style={{
                          width: 48,
                          height: 48,
                          borderRadius: 12,
                          objectFit: 'contain',
                          background: 'var(--white)',
                          padding: 6,
                          border: '1px solid var(--beige-300)',
                        }}
                      />
                    ) : (
                      <div
                        style={{
                          width: 48,
                          height: 48,
                          borderRadius: 12,
                          background: 'var(--white)',
                          color: 'var(--green-800)',
                          display: 'grid',
                          placeItems: 'center',
                          border: '1px solid var(--beige-300)',
                        }}
                      >
                        <Landmark size={24} />
                      </div>
                    )}

                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                        <h3 style={{ margin: 0, fontSize: '1.15rem', color: 'var(--green-900)' }}>
                          {conn.institutionName}
                        </h3>
                        <span className="badge badge-provider">
                          {getProviderLabel(conn.provider)}
                        </span>
                        <span className={`badge badge-${statusInfo.tone}`}>
                          {statusInfo.label}
                        </span>
                      </div>
                      <p style={{ margin: '6px 0 0', fontSize: '0.925rem', color: 'var(--gray-600)' }}>
                        {conn.accountsCount} conta(s) · {conn.cardsCount} cartão(ões) · Última
                        sincronização: {formatDateTime(conn.lastSyncedAt)}
                      </p>
                      {conn.errorMessage && (
                        <p style={{ margin: '6px 0 0', fontSize: '0.9rem', color: 'var(--expense)' }}>
                          Detalhe: {conn.errorMessage}
                        </p>
                      )}
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      disabled={isBusy}
                      onClick={() => onSyncConnection(conn.id, true)}
                    >
                      <RefreshCw size={17} />
                      {isBusy ? 'Sincronizando...' : 'Sincronizar agora'}
                    </button>

                    {(conn.status === 'ACTION_REQUIRED' ||
                      conn.status === 'ERROR' ||
                      conn.status === 'OUTDATED') && (
                      <button
                        type="button"
                        className="btn btn-soft btn-sm"
                        disabled={isBusy}
                        onClick={() => onStartConnectWidget(conn.provider, conn.id)}
                      >
                        Reconectar
                      </button>
                    )}

                    <button
                      type="button"
                      className="btn btn-danger-ghost"
                      disabled={isBusy}
                      onClick={() => onDeleteConnection(conn)}
                    >
                      <Trash2 size={18} />
                      Desconectar
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
