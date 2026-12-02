'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  CreditCard as CreditCardIcon,
  Landmark,
  LayoutDashboard,
  Leaf,
  LogOut,
  Plus,
  Wallet,
} from 'lucide-react';
import type {
  Account,
  ConnectSession,
  CreateLocalAccountInput,
  CreateLocalCardInput,
  CreateLocalTransactionInput,
  CreditCard,
  DashboardSummary,
  ProviderConnection,
  ProviderInfo,
  Transaction,
  TransactionTargetType,
} from '@/lib/types';
import { AccountModal } from '@/components/AccountModal';
import { BillsModal } from '@/components/BillsModal';
import { CardModal } from '@/components/CardModal';
import { CardTransactionsModal } from '@/components/CardTransactionsModal';
import { ProviderConnectModal } from '@/components/ProviderConnectModal';
import { TransactionModal } from '@/components/TransactionModal';
import { api } from '@/lib/api';
import { getCurrentMonthKey, getMonthKeyFromDate } from '@/lib/format';
import { AccountsPage } from '@/views/AccountsPage';
import { CardsPage } from '@/views/CardsPage';
import { ConnectionsPage } from '@/views/ConnectionsPage';
import { OverviewPage } from '@/views/OverviewPage';
import { TransactionsPage } from '@/views/TransactionsPage';

type TabKey = 'overview' | 'accounts' | 'cards' | 'transactions' | 'connections';

interface ToastState {
  tone: 'success' | 'error';
  message: string;
}

const PAGE_META: Record<TabKey, { title: string; subtitle: string }> = {
  overview: {
    title: 'Visão Geral',
    subtitle: 'Acompanhe seu patrimônio local e bancário com clareza',
  },
  accounts: {
    title: 'Contas e Carteiras',
    subtitle: 'Gerencie saldos locais e visualize contas sincronizadas automaticamente',
  },
  cards: {
    title: 'Cartões de Crédito',
    subtitle: 'Controle limites, faturas e compras de cartões locais e conectados',
  },
  transactions: {
    title: 'Extrato Unificado',
    subtitle: 'Todas as receitas e despesas organizadas por mês',
  },
  connections: {
    title: 'Conexões Bancárias',
    subtitle: 'Conecte instituições pelo Meu Pluggy e acompanhe a sincronização',
  },
};

export function VerdaApp() {
  const [activeTab, setActiveTab] = useState<TabKey>('overview');
  const [overviewMonth, setOverviewMonth] = useState<string>(() => getCurrentMonthKey());
  const [statementMonth, setStatementMonth] = useState<string>(() => getCurrentMonthKey());
  const [statementInitialTarget, setStatementInitialTarget] = useState<string | undefined>(
    undefined
  );

  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [cards, setCards] = useState<CreditCard[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [providers, setProviders] = useState<ProviderInfo[]>([]);
  const [connections, setConnections] = useState<ProviderConnection[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);

  const [showAccountModal, setShowAccountModal] = useState(false);
  const [showCardModal, setShowCardModal] = useState(false);
  const [txModalConfig, setTxModalConfig] = useState<{
    open: boolean;
    targetType?: TransactionTargetType;
    targetId?: string;
  }>({ open: false });
  const [billsCard, setBillsCard] = useState<CreditCard | null>(null);
  const [transactionsCard, setTransactionsCard] = useState<CreditCard | null>(null);
  const [connectModal, setConnectModal] = useState<{
    session: ConnectSession;
    providerDisplayName: string;
  } | null>(null);

  const [busyConnectionId, setBusyConnectionId] = useState<string | null>(null);
  const [launchingProvider, setLaunchingProvider] = useState<string | null>(null);
  const [seeding, setSeeding] = useState(false);
  const [authEnabled, setAuthEnabled] = useState(false);

  const availableMonths = useMemo(
    () =>
      Array.from(new Set(transactions.map((t) => getMonthKeyFromDate(t.date)))).sort((a, b) =>
        b.localeCompare(a)
      ),
    [transactions]
  );

  const showToast = useCallback((tone: 'success' | 'error', message: string) => {
    setToast({ tone, message });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 5000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const refreshAll = useCallback(async () => {
    try {
      setLoadError(null);
      const [summaryRes, accountsRes, cardsRes, txRes, providersRes, connectionsRes, authRes] =
        await Promise.all([
          api.getSummary(overviewMonth),
          api.getAccounts(),
          api.getCards(),
          api.getTransactions({ limit: 2500 }),
          api.getProviders(),
          api.getConnections(),
          api.getAuthSession(),
        ]);

      setSummary(summaryRes);
      setAccounts(accountsRes.accounts);
      setCards(cardsRes.cards);
      setTransactions(txRes.transactions);
      setProviders(providersRes.providers);
      setConnections(connectionsRes.connections);
      setAuthEnabled(authRes.authEnabled);
    } catch (err) {
      setLoadError(
        err instanceof Error
          ? err.message
          : 'Não foi possível carregar os dados das Serverless Functions.'
      );
    } finally {
      setLoading(false);
    }
  }, [overviewMonth]);

  useEffect(() => {
    void refreshAll();
  }, [refreshAll]);

  // ---- Ações Locais ----

  async function handleCreateAccount(input: CreateLocalAccountInput) {
    await api.createAccount(input);
    await refreshAll();
    showToast('success', 'Conta local criada com sucesso.');
  }

  async function handleDeleteLocalAccount(account: Account) {
    if (!window.confirm(`Deseja excluir a conta local "${account.name}" e seus lançamentos?`)) {
      return;
    }
    try {
      await api.deleteAccount(account.id);
      await refreshAll();
      showToast('success', 'Conta local excluída.');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Erro ao excluir conta.');
    }
  }

  async function handleCreateCard(input: CreateLocalCardInput) {
    await api.createCard(input);
    await refreshAll();
    showToast('success', 'Cartão local criado com sucesso.');
  }

  async function handleDeleteLocalCard(card: CreditCard) {
    if (!window.confirm(`Deseja excluir o cartão local "${card.name}" e seus lançamentos?`)) {
      return;
    }
    try {
      await api.deleteCard(card.id);
      await refreshAll();
      showToast('success', 'Cartão local excluído.');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Erro ao excluir cartão.');
    }
  }

  async function handleCreateTransaction(input: CreateLocalTransactionInput) {
    await api.createTransaction(input);
    await refreshAll();
    showToast('success', 'Transação local registrada e saldo atualizado.');
  }

  async function handleDeleteLocalTransaction(tx: Transaction) {
    if (!window.confirm(`Deseja excluir o lançamento "${tx.description}"?`)) {
      return;
    }
    try {
      await api.deleteTransaction(tx.id);
      await refreshAll();
      showToast('success', 'Transação removida e saldo recalculado.');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Erro ao excluir transação.');
    }
  }

  async function handleSeedDemo() {
    setSeeding(true);
    try {
      const res = await api.seedDemo();
      await refreshAll();
      showToast('success', res.message);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Erro ao criar exemplo local.');
    } finally {
      setSeeding(false);
    }
  }

  // ---- Ações de Provedores / Meu Pluggy ----

  const syncRegisteredConnection = useCallback(
    async (providerKey: string, externalConnectionId: string) => {
      try {
        showToast('success', 'Conexão autorizada! Sincronizando contas, cartões e transações...');
        const result = await api.registerConnection(providerKey, externalConnectionId);
        await refreshAll();
        if (result.warnings.length > 0) {
          showToast('error', `Conectado com avisos: ${result.warnings[0]}`);
        } else {
          showToast(
            'success',
            `${result.connection.institutionName} conectado! ${result.accountsSynced} conta(s), ${result.cardsSynced} cartão(ões) e ${result.transactionsSynced} transação(ões) sincronizadas.`
          );
        }
      } catch (err) {
        showToast(
          'error',
          err instanceof Error ? err.message : 'Erro ao sincronizar dados do banco.'
        );
      }
    },
    [refreshAll, showToast]
  );

  async function handleStartConnectWidget(providerKey: string, connectionId?: string) {
    setLaunchingProvider(providerKey);
    try {
      const session = await api.createConnectSession(providerKey, { connectionId });

      if (session.provider === 'pluggy') {
        // Import dinâmico no client para compatibilidade total com SSR do Next.js
        const { PluggyConnect } = await import('pluggy-connect-sdk');
        let capturedItemId: string | null = null;
        let syncedItemId: string | null = null;

        const pluggyWidget = new PluggyConnect({
          connectToken: session.connectToken,
          includeSandbox: session.includeSandbox,
          updateItem: session.updateExternalConnectionId,
          language: 'pt',
          theme: 'light',
          onEvent: (payload) => {
            if ('item' in payload && payload.item?.id) {
              capturedItemId = payload.item.id;
            }
          },
          onSuccess: ({ item }) => {
            if (item?.id) {
              capturedItemId = item.id;
              syncedItemId = item.id;
              void syncRegisteredConnection('pluggy', item.id);
            }
          },
          onError: (err) => {
            const existingItemId = err?.data?.item?.id || capturedItemId;
            if (existingItemId && syncedItemId !== existingItemId) {
              syncedItemId = existingItemId;
              void syncRegisteredConnection('pluggy', existingItemId);
              return;
            }
            const rawMsg = err?.message || 'Não foi possível concluir a conexão com o banco.';
            const friendlyMsg = rawMsg.toUpperCase().includes('ALREADY_UPDATING')
              ? 'Este banco já está em sincronização na Pluggy. Aguarde cerca de 30 segundos e tente novamente ou clique em "Sincronizar agora".'
              : rawMsg;
            showToast('error', friendlyMsg);
          },
          onClose: () => {
            if (capturedItemId && syncedItemId !== capturedItemId) {
              syncedItemId = capturedItemId;
              void syncRegisteredConnection('pluggy', capturedItemId);
            }
          },
        });
        await pluggyWidget.init();
        return;
      }

      const info = providers.find((p) => p.key === providerKey);
      setConnectModal({
        session,
        providerDisplayName: info?.displayName ?? providerKey,
      });
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Erro ao iniciar conexão.');
    } finally {
      setLaunchingProvider(null);
    }
  }

  const handleWidgetSuccess = useCallback(
    async (externalConnectionId: string) => {
      if (!connectModal) return;
      const providerKey = connectModal.session.provider;
      setConnectModal(null);
      await syncRegisteredConnection(providerKey, externalConnectionId);
    },
    [connectModal, syncRegisteredConnection]
  );

  const handleWidgetError = useCallback(
    (message: string) => {
      showToast('error', message);
    },
    [showToast]
  );

  async function handleImportExistingItem(providerKey: string, externalConnectionId: string) {
    try {
      const result = await api.registerConnection(providerKey, externalConnectionId);
      await refreshAll();
      if (result.warnings.length > 0) {
        showToast('error', `Importado com avisos: ${result.warnings[0]}`);
      } else {
        showToast(
          'success',
          `${result.connection.institutionName} importado! ${result.accountsSynced} conta(s), ${result.cardsSynced} cartão(ões) e ${result.transactionsSynced} transação(ões).`
        );
      }
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Não foi possível importar o Item ID.');
    }
  }

  async function handleSyncConnection(connectionId: string, triggerRefresh: boolean) {
    setBusyConnectionId(connectionId);
    try {
      const result = await api.syncConnection(connectionId, triggerRefresh);
      await refreshAll();
      if (result.warnings.length > 0) {
        showToast('error', `Sincronizado com avisos: ${result.warnings[0]}`);
      } else {
        showToast(
          'success',
          `Sincronização concluída: ${result.accountsSynced} conta(s), ${result.cardsSynced} cartão(ões) e ${result.transactionsSynced} transação(ões).`
        );
      }
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Falha ao sincronizar conexão.');
    } finally {
      setBusyConnectionId(null);
    }
  }

  async function handleDeleteConnection(connection: ProviderConnection) {
    if (
      !window.confirm(
        `Desconectar "${connection.institutionName}"? As contas, cartões e transações sincronizados dessa instituição serão removidos do aplicativo.`
      )
    ) {
      return;
    }
    setBusyConnectionId(connection.id);
    try {
      await api.deleteConnection(connection.id, false);
      await refreshAll();
      showToast('success', `${connection.institutionName} desconectado com sucesso.`);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Erro ao desconectar instituição.');
    } finally {
      setBusyConnectionId(null);
    }
  }

  const navItems: Array<{
    key: TabKey;
    label: string;
    icon: typeof LayoutDashboard;
    count?: number;
  }> = [
    { key: 'overview', label: 'Visão Geral', icon: LayoutDashboard },
    { key: 'accounts', label: 'Contas', icon: Wallet, count: accounts.length },
    { key: 'cards', label: 'Cartões', icon: CreditCardIcon, count: cards.length },
    { key: 'transactions', label: 'Extrato', icon: ArrowLeftRight },
    { key: 'connections', label: 'Conexões', icon: Landmark, count: connections.length },
  ];

  const hasLocalTargets =
    accounts.some((a) => a.canAddManualTransactions) ||
    cards.some((c) => c.canAddManualTransactions);

  return (
    <div className="app-shell">
      <aside className="sidebar" aria-label="Navegação principal">
        <div className="brand">
          <div className="brand-mark" aria-hidden="true">
            <Leaf size={24} />
          </div>
          <div>
            <p className="brand-title">Verda Finanças</p>
            <p className="brand-subtitle">Local &amp; Open Finance</p>
          </div>
        </div>

        <nav className="nav-list">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.key}
                type="button"
                className={`nav-item ${activeTab === item.key ? 'active' : ''}`}
                onClick={() => setActiveTab(item.key)}
                aria-current={activeTab === item.key ? 'page' : undefined}
              >
                <Icon size={20} />
                <span>{item.label}</span>
                {item.count !== undefined && item.count > 0 && (
                  <span className="nav-badge tabular">{item.count}</span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <p className="sidebar-footer-title">Local + Provedores</p>
          <p className="sidebar-footer-text">
            Contas e cartões conectados sincronizam automaticamente. Lançamentos manuais ficam
            exclusivos nos seus itens locais.
          </p>
          {authEnabled && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              style={{ width: '100%', marginTop: 4 }}
              onClick={async () => {
                await api.logout();
                window.location.href = '/login';
              }}
            >
              <LogOut size={17} />
              Sair da conta
            </button>
          )}
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <div>
            <h1 className="page-heading">{PAGE_META[activeTab].title}</h1>
            <p className="page-subheading">{PAGE_META[activeTab].subtitle}</p>
          </div>

          <div className="topbar-actions">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setActiveTab('connections')}
            >
              <Landmark size={19} />
              Conectar banco
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => setTxModalConfig({ open: true })}
              title={
                hasLocalTargets
                  ? 'Registrar receita ou despesa em conta ou cartão local'
                  : 'Crie primeiro uma conta ou cartão local'
              }
            >
              <Plus size={20} />
              Nova transação local
            </button>
          </div>
        </header>

        <main className="content">
          {loadError && (
            <div className="notice notice-error">
              <div>
                <strong>Erro ao carregar dados:</strong> {loadError}
              </div>
            </div>
          )}

          {loading ? (
            <div className="card">
              <p style={{ margin: 0 }}>Carregando suas finanças...</p>
            </div>
          ) : (
            <>
              {activeTab === 'overview' && (
                <OverviewPage
                  summary={summary}
                  providers={providers}
                  selectedMonth={overviewMonth}
                  availableMonths={availableMonths}
                  onChangeMonth={(m) => setOverviewMonth(m)}
                  onOpenNewTransaction={() => setTxModalConfig({ open: true })}
                  onGoToConnections={() => setActiveTab('connections')}
                  onGoToTransactions={() => {
                    setStatementMonth(overviewMonth);
                    setActiveTab('transactions');
                  }}
                  onSeedDemo={handleSeedDemo}
                  seeding={seeding}
                />
              )}

              {activeTab === 'accounts' && (
                <AccountsPage
                  accounts={accounts}
                  onOpenNewAccount={() => setShowAccountModal(true)}
                  onAddTransactionForAccount={(accountId) =>
                    setTxModalConfig({ open: true, targetType: 'ACCOUNT', targetId: accountId })
                  }
                  onDeleteLocalAccount={handleDeleteLocalAccount}
                  onGoToConnections={() => setActiveTab('connections')}
                />
              )}

              {activeTab === 'cards' && (
                <CardsPage
                  cards={cards}
                  onOpenNewCard={() => setShowCardModal(true)}
                  onAddTransactionForCard={(cardId) =>
                    setTxModalConfig({ open: true, targetType: 'CARD', targetId: cardId })
                  }
                  onViewTransactions={(card) => setTransactionsCard(card)}
                  onViewBills={(card) => setBillsCard(card)}
                  onDeleteLocalCard={handleDeleteLocalCard}
                  onGoToConnections={() => setActiveTab('connections')}
                />
              )}

              {activeTab === 'transactions' && (
                <TransactionsPage
                  transactions={transactions}
                  accounts={accounts}
                  cards={cards}
                  selectedMonth={statementMonth}
                  availableMonths={availableMonths}
                  initialTargetFilter={statementInitialTarget}
                  onChangeMonth={(m) => setStatementMonth(m)}
                  onClearInitialTargetFilter={() => setStatementInitialTarget(undefined)}
                  onOpenNewTransaction={() => setTxModalConfig({ open: true })}
                  onDeleteLocalTransaction={handleDeleteLocalTransaction}
                />
              )}

              {activeTab === 'connections' && (
                <ConnectionsPage
                  providers={providers}
                  connections={connections}
                  busyConnectionId={busyConnectionId}
                  launchingProvider={launchingProvider}
                  onStartConnectWidget={handleStartConnectWidget}
                  onImportExistingItem={handleImportExistingItem}
                  onSyncConnection={handleSyncConnection}
                  onDeleteConnection={handleDeleteConnection}
                />
              )}
            </>
          )}
        </main>
      </div>

      <nav className="mobile-nav" aria-label="Navegação móvel">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.key}
              type="button"
              className={activeTab === item.key ? 'active' : ''}
              onClick={() => setActiveTab(item.key)}
            >
              <Icon size={20} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {showAccountModal && (
        <AccountModal
          onSubmit={handleCreateAccount}
          onClose={() => setShowAccountModal(false)}
        />
      )}

      {showCardModal && (
        <CardModal onSubmit={handleCreateCard} onClose={() => setShowCardModal(false)} />
      )}

      {txModalConfig.open && (
        <TransactionModal
          accounts={accounts}
          cards={cards}
          initialTargetType={txModalConfig.targetType}
          initialTargetId={txModalConfig.targetId}
          onSubmit={handleCreateTransaction}
          onClose={() => setTxModalConfig({ open: false })}
        />
      )}

      {billsCard && <BillsModal card={billsCard} onClose={() => setBillsCard(null)} />}

      {transactionsCard && (
        <CardTransactionsModal
          card={transactionsCard}
          onAddLocalTransaction={(cardId) =>
            setTxModalConfig({ open: true, targetType: 'CARD', targetId: cardId })
          }
          onDeleteLocalTransaction={handleDeleteLocalTransaction}
          onOpenInFullStatement={(cardId) => {
            setStatementMonth('ALL');
            setStatementInitialTarget(`CARD:${cardId}`);
            setActiveTab('transactions');
          }}
          onClose={() => setTransactionsCard(null)}
        />
      )}

      {connectModal && (
        <ProviderConnectModal
          session={connectModal.session}
          providerDisplayName={connectModal.providerDisplayName}
          onSuccess={handleWidgetSuccess}
          onError={handleWidgetError}
          onClose={() => setConnectModal(null)}
        />
      )}

      {toast && (
        <div className={`toast ${toast.tone}`} role="status" aria-live="polite">
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
}
