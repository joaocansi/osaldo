import { useCallback, useEffect, useMemo, useState } from 'react';
import { saldoApi } from '../../api/bridge';
import type {
  CardInvoiceSummary,
  CashAccountOverview,
  FinanceAccount,
} from '../../api/types';
import { DESKTOP_TABS, DesktopMenuBar, type DesktopTabId } from '../../components/desktop/DesktopMenuBar';
import { DesktopStatusBar } from '../../components/desktop/DesktopStatusBar';
import { prefetchDefaultAnalytics } from '../../hooks/useAnalyticsRange';
import { useKeyboardShortcuts } from '../../hooks/useKeyboardShortcuts';
import type { useSaldoApp } from '../../hooks/useSaldoApp';
import type { ClassicPalette } from '../../theme/classicTokens';
import { AnalyticsView } from '../shared/AnalyticsView';
import { ConsultasView } from '../shared/ConsultasView';
import { SettingsView } from '../shared/SettingsView';
import { ShellModalsHost } from '../shared/ShellModalsHost';
import { useShellModals } from '../shared/useShellModals';
import { AccountDetailPanel } from './AccountDetailPanel';
import { AccountsTab } from './AccountsTab';
import { BudgetsTab } from './BudgetsTab';
import { CardDetailPanel } from './CardDetailPanel';
import { CardsTab } from './CardsTab';
import { FixedTab } from './FixedTab';
import { RazaoTab } from './RazaoTab';

interface DesktopClassicShellProps {
  app: ReturnType<typeof useSaldoApp>;
  palette: ClassicPalette;
}

/**
 * Thin Desktop Classic Shell aggregator composing menu bar, active feature tab,
 * bottom status bar, keyboard shortcuts, and the shared modal host.
 */
export function DesktopClassicShell({ app, palette }: DesktopClassicShellProps) {
  const [activeTab, setActiveTab] = useState<DesktopTabId>('razao');
  const [detailAccountId, setDetailAccountId] = useState<string | null>(null);
  const [detailCardId, setDetailCardId] = useState<string | null>(null);

  const modals = useShellModals(app);
  const { actions } = modals;

  // Quietly warm up default 3-month analytics after first paint so the very first click
  // on `Análises` opens instantaneously from cache.
  useEffect(() => {
    const timer = setTimeout(() => {
      prefetchDefaultAnalytics(app.monthKey, app.revision);
    }, 600);
    return () => clearTimeout(timer);
  }, [app.monthKey, app.revision]);

  const handleSelectTab = useCallback((t: DesktopTabId) => {
    setDetailAccountId(null);
    setDetailCardId(null);
    setActiveTab(t);
  }, []);

  const handleOpenAccountDetail = useCallback((acc: FinanceAccount) => {
    if (acc.kind === 'card') {
      setDetailAccountId(null);
      setDetailCardId(acc.id);
    } else {
      setDetailCardId(null);
      setDetailAccountId(acc.id);
    }
  }, []);

  const handleOpenAccountDetailByOverview = useCallback((ov: CashAccountOverview) => {
    setDetailCardId(null);
    setDetailAccountId(ov.account.id);
  }, []);

  const handleOpenCardDetailBySummary = useCallback((s: CardInvoiceSummary) => {
    setDetailAccountId(null);
    setDetailCardId(s.card.id);
  }, []);

  const handleBackFromAccountDetail = useCallback(() => setDetailAccountId(null), []);
  const handleBackFromCardDetail = useCallback(() => setDetailCardId(null), []);
  const handleOpenConsultas = useCallback(() => setActiveTab('consultas'), []);
  const handleOpenSettings = useCallback(() => setActiveTab('settings'), []);
  const handleSyncNowClick = useCallback(() => {
    void app.syncNow();
  }, [app.syncNow]);

  useKeyboardShortcuts(
    useMemo(
      () => ({
        onSelectTabIndex: (idx) => {
          const tab = DESKTOP_TABS[idx];
          if (tab) handleSelectTab(tab.id);
        },
        onNewTransaction: actions.handleNewExpense,
        onNewTransfer: actions.handleNewTransferBlank,
        onOpenConsultas: handleOpenConsultas,
      }),
      [handleSelectTab, actions.handleNewExpense, actions.handleNewTransferBlank, handleOpenConsultas],
    ),
  );

  const handleExportCsvClick = useCallback(() => {
    void saldoApi.exportCsv(app.monthKey).then((csv) => {
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `saldo-${app.monthKey}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    });
  }, [app.monthKey]);

  const detailOverview = useMemo(
    () =>
      detailAccountId && app.dashboard
        ? app.dashboard.accountOverviews.find((o) => o.account.id === detailAccountId) ?? null
        : null,
    [detailAccountId, app.dashboard],
  );

  const detailCardSummary = useMemo(
    () =>
      detailCardId && app.dashboard
        ? app.dashboard.cardSummaries.find((s) => s.card.id === detailCardId) ?? null
        : null,
    [detailCardId, app.dashboard],
  );

  const detailTxs = useMemo(
    () =>
      detailAccountId && app.dashboard
        ? app.dashboard.monthTransactions.filter(
            (t) => t.accountId === detailAccountId || t.targetAccountId === detailAccountId,
          )
        : [],
    [detailAccountId, app.dashboard],
  );

  if (!app.hydration || !app.dashboard) return null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', width: '100%', height: '100%', background: palette.bg, color: palette.ink }}>
      <DesktopMenuBar
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        onToggleTheme={actions.handleToggleTheme}
        palette={palette}
      />

      {app.error && (
        <div style={{ padding: '6px 14px', background: palette.redBg, borderBottom: `1px solid ${palette.redBorder}`, color: palette.red, fontSize: 12, display: 'flex', justifyContent: 'space-between' }}>
          <span>{app.error}</span>
          <button type="button" onClick={app.clearError} style={{ border: 'none', background: 'transparent', color: palette.red, cursor: 'pointer', fontWeight: 700 }}>
            Fechar
          </button>
        </div>
      )}

      {detailOverview ? (
        <AccountDetailPanel
          overview={detailOverview}
          transactions={detailTxs}
          accounts={app.hydration.accounts}
          monthKey={app.monthKey}
          palette={palette}
          onBack={handleBackFromAccountDetail}
          onChangeMonth={app.setMonthKey}
          onEditAccount={actions.handleEditAccount}
          onNewInAccount={actions.handleNewInAccount}
          onTransferFromAccount={actions.handleTransferFromAccount}
          onTogglePaid={actions.handleTogglePaid}
          onEditTx={actions.handleEditTx}
          onDeleteTx={actions.handleDeleteTx}
        />
      ) : detailCardSummary ? (
        <CardDetailPanel
          summary={detailCardSummary}
          accounts={app.hydration.accounts}
          monthKey={app.monthKey}
          palette={palette}
          onBack={handleBackFromCardDetail}
          onChangeMonth={app.setMonthKey}
          onNewChargeInCard={actions.handleNewInAccount}
          onPayInvoice={actions.handlePayInvoice}
          onEditCard={actions.handleEditCard}
          onEditTx={actions.handleEditTx}
          onDeleteTx={actions.handleDeleteTx}
        />
      ) : activeTab === 'razao' ? (
        <RazaoTab
          dashboard={app.dashboard}
          accounts={app.hydration.accounts}
          monthKey={app.monthKey}
          selectedAccountId={app.selectedAccountId}
          palette={palette}
          onChangeMonth={app.setMonthKey}
          onSelectAccount={app.setSelectedAccountId}
          onOpenAccountDetail={handleOpenAccountDetail}
          onNewTransaction={actions.handleNewExpense}
          onVoiceEntry={actions.handleVoiceEntry}
          onTransfer={actions.handleNewTransferBlank}
          onNewAccount={actions.handleNewAccount}
          onOpenConsultas={handleOpenConsultas}
          onExportCsv={handleExportCsvClick}
          onTogglePaid={actions.handleTogglePaid}
          onEditTx={actions.handleEditTx}
          onDeleteTx={actions.handleDeleteTx}
        />
      ) : activeTab === 'accounts' ? (
        <AccountsTab
          overviews={app.dashboard.accountOverviews}
          monthKey={app.monthKey}
          palette={palette}
          onChangeMonth={app.setMonthKey}
          onNewAccount={actions.handleNewAccount}
          onNewTransaction={actions.handleNewExpense}
          onOpenDetail={handleOpenAccountDetailByOverview}
          onEditAccount={actions.handleEditAccount}
        />
      ) : activeTab === 'cards' ? (
        <CardsTab
          summaries={app.dashboard.cardSummaries}
          accounts={app.hydration.accounts}
          monthKey={app.monthKey}
          palette={palette}
          onChangeMonth={app.setMonthKey}
          onNewCard={actions.handleNewCard}
          onOpenDetail={handleOpenCardDetailBySummary}
          onPayInvoice={actions.handlePayInvoice}
          onEditCard={actions.handleEditCard}
        />
      ) : activeTab === 'fixed' ? (
        <FixedTab
          rows={app.dashboard.fixedAndInstallmentRows}
          accounts={app.hydration.accounts}
          monthKey={app.monthKey}
          viewMode={app.hydration.fixedViewMode}
          palette={palette}
          onChangeMonth={app.setMonthKey}
          onChangeViewMode={actions.handleChangeFixedViewMode}
          onNewFixed={actions.handleNewFixed}
          onTogglePaid={actions.handleTogglePaid}
          onEditTx={actions.handleEditTx}
          onDeleteTx={actions.handleDeleteTx}
        />
      ) : activeTab === 'budgets' ? (
        <BudgetsTab
          budgets={app.dashboard.budgets}
          monthKey={app.monthKey}
          palette={palette}
          onChangeMonth={app.setMonthKey}
          onNewBudget={actions.handleNewBudget}
          onEditBudget={actions.handleEditBudget}
          onDeleteBudget={actions.handleDeleteBudget}
        />
      ) : activeTab === 'analytics' ? (
        <AnalyticsView
          platform="desktop"
          monthKey={app.monthKey}
          revision={app.revision}
          palette={palette}
        />
      ) : activeTab === 'consultas' ? (
        <ConsultasView
          platform="desktop"
          monthKey={app.monthKey}
          ai={app.hydration.ai}
          aiHasApiKey={app.hydration.aiHasApiKey}
          palette={palette}
          onChangeMonth={app.setMonthKey}
          onOpenSettings={handleOpenSettings}
        />
      ) : (
        <SettingsView
          platform="desktop"
          hydration={app.hydration}
          palette={palette}
          onToggleTheme={actions.handleToggleTheme}
          onSaveDisplayName={app.saveDisplayName}
          onUpdateAiSettings={app.updateAiSettings}
          onSetVoiceEntryEnabled={app.setVoiceEntryEnabled}
          onOpenConnectDrive={actions.handleOpenConnectDrive}
          onSyncNow={app.syncNow}
          onSetAutoSync={app.setAutoSync}
          onResolveConflict={app.resolveSyncConflict}
          onDisconnectDrive={app.disconnectGoogleDrive}
          onFactoryReset={app.factoryReset}
          syncPhase={app.syncPhase}
        />
      )}

      <DesktopStatusBar
        sync={app.hydration.sync}
        syncPhase={app.syncPhase}
        onSyncNow={handleSyncNowClick}
        palette={palette}
      />

      <ShellModalsHost platform="desktop" app={app} modals={modals} palette={palette} />
    </div>
  );
}
