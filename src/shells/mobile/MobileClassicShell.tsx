import { useCallback, useEffect, useState } from 'react';
import { MobileBottomNav, type MobileMainTab } from '../../components/mobile/MobileBottomNav';
import { MobileHeader } from '../../components/mobile/MobileHeader';
import { MobileQuickActionSheet } from '../../components/mobile/MobileQuickActionSheet';
import { prefetchDefaultAnalytics } from '../../hooks/useAnalyticsRange';
import type { useSaldoApp } from '../../hooks/useSaldoApp';
import type { ClassicPalette } from '../../theme/classicTokens';
import { AnalyticsView } from '../shared/AnalyticsView';
import { ConsultasView } from '../shared/ConsultasView';
import { SettingsView } from '../shared/SettingsView';
import { ShellModalsHost } from '../shared/ShellModalsHost';
import { useShellModals } from '../shared/useShellModals';
import { MobileAccountsView } from './MobileAccountsView';
import { MobileCardsView } from './MobileCardsView';
import { MobileFixedView } from './MobileFixedView';
import { MobileMoreView } from './MobileMoreView';
import { MobileRazaoView } from './MobileRazaoView';

interface MobileClassicShellProps {
  app: ReturnType<typeof useSaldoApp>;
  palette: ClassicPalette;
}

/**
 * Thin Mobile Classic Shell aggregator:
 * - Hides the month selector on non-temporal views (`Mais` and `Configurações`)
 * - Keeps `Análises & Metas` integrated inside the main shell (Header + Bottom Bar)
 * - Delegates all 7 modals to the shared `useShellModals` + `ShellModalsHost`
 */
export function MobileClassicShell({ app, palette }: MobileClassicShellProps) {
  const [activeTab, setActiveTab] = useState<MobileMainTab>('razao');
  const [quickOpen, setQuickOpen] = useState(false);

  const modals = useShellModals(app);
  const { actions } = modals;

  useEffect(() => {
    const timer = setTimeout(() => {
      prefetchDefaultAnalytics(app.monthKey, app.revision);
    }, 700);
    return () => clearTimeout(timer);
  }, [app.monthKey, app.revision]);

  const handleSelectTab = useCallback((t: MobileMainTab) => {
    setActiveTab(t);
  }, []);
  const handleOpenConsultas = useCallback(() => setActiveTab('consultas'), []);
  const handleOpenAnalytics = useCallback(() => setActiveTab('analytics'), []);
  const handleOpenSettings = useCallback(() => setActiveTab('settings'), []);
  const handleOpenQuick = useCallback(() => setQuickOpen(true), []);
  const handleCloseQuick = useCallback(() => setQuickOpen(false), []);

  if (!app.hydration || !app.dashboard) return null;

  const showMonthStepper = activeTab !== 'more' && activeTab !== 'settings';
  const headerTitle =
    activeTab === 'more'
      ? 'SALDO · MENU'
      : activeTab === 'settings'
        ? 'SALDO · CONFIG.'
        : 'SALDO';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', width: '100%', height: '100%', background: palette.bg, color: palette.ink }}>
      <MobileHeader
        monthKey={app.monthKey}
        onChangeMonth={app.setMonthKey}
        showMonthStepper={showMonthStepper}
        title={headerTitle}
        settingsActive={activeTab === 'settings'}
        onOpenSettings={handleOpenSettings}
        onToggleTheme={actions.handleToggleTheme}
        palette={palette}
      />

      {app.error && (
        <div style={{ padding: '7px 12px', background: palette.redBg, borderBottom: `1px solid ${palette.redBorder}`, color: palette.red, fontSize: 12, display: 'flex', justifyContent: 'space-between' }}>
          <span>{app.error}</span>
          <button type="button" onClick={app.clearError} style={{ border: 'none', background: 'transparent', color: palette.red, fontWeight: 700, cursor: 'pointer' }}>
            OK
          </button>
        </div>
      )}

      {activeTab === 'razao' && (
        <MobileRazaoView
          dashboard={app.dashboard}
          accounts={app.hydration.accounts}
          selectedAccountId={app.selectedAccountId}
          palette={palette}
          onSelectAccount={app.setSelectedAccountId}
          onTransfer={actions.handleNewTransferBlank}
          onOpenConsultas={handleOpenConsultas}
          onOpenAnalytics={handleOpenAnalytics}
          onTogglePaid={actions.handleTogglePaid}
          onEditTx={actions.handleEditTx}
          onDeleteTx={actions.handleDeleteTx}
        />
      )}

      {activeTab === 'accounts' && (
        <MobileAccountsView
          overviews={app.dashboard.accountOverviews}
          monthTransactions={app.dashboard.monthTransactions}
          accounts={app.hydration.accounts}
          palette={palette}
          onNewAccount={actions.handleNewAccount}
          onNewTransaction={actions.handleNewExpense}
          onTransfer={actions.handleNewTransfer}
          onEditAccount={actions.handleEditAccount}
          onNewInAccount={actions.handleNewInAccount}
          onTogglePaid={actions.handleTogglePaid}
          onEditTx={actions.handleEditTx}
          onDeleteTx={actions.handleDeleteTx}
        />
      )}

      {activeTab === 'cards' && (
        <MobileCardsView
          summaries={app.dashboard.cardSummaries}
          accounts={app.hydration.accounts}
          monthKey={app.monthKey}
          palette={palette}
          onNewCard={actions.handleNewCard}
          onNewChargeInCard={actions.handleNewInAccount}
          onPayInvoice={actions.handlePayInvoice}
          onEditCard={actions.handleEditCard}
          onEditTx={actions.handleEditTx}
          onDeleteTx={actions.handleDeleteTx}
        />
      )}

      {activeTab === 'analytics' && (
        <AnalyticsView
          platform="mobile"
          monthKey={app.monthKey}
          revision={app.revision}
          palette={palette}
          onNewBudget={actions.handleNewBudget}
          onEditBudget={actions.handleEditBudget}
          onDeleteBudget={actions.handleDeleteBudget}
        />
      )}

      {activeTab === 'fixed' && (
        <MobileFixedView
          rows={app.dashboard.fixedAndInstallmentRows}
          accounts={app.hydration.accounts}
          monthKey={app.monthKey}
          viewMode={app.hydration.fixedViewMode}
          palette={palette}
          onChangeViewMode={actions.handleChangeFixedViewMode}
          onNewFixed={actions.handleNewFixed}
          onTogglePaid={actions.handleTogglePaid}
          onEditTx={actions.handleEditTx}
          onDeleteTx={actions.handleDeleteTx}
        />
      )}

      {activeTab === 'consultas' && (
        <ConsultasView
          platform="mobile"
          monthKey={app.monthKey}
          ai={app.hydration.ai}
          aiHasApiKey={app.hydration.aiHasApiKey}
          palette={palette}
          onOpenSettings={handleOpenSettings}
        />
      )}

      {activeTab === 'more' && (
        <MobileMoreView
          fixedCount={app.dashboard.fixedAndInstallmentRows.length}
          budgetsCount={app.dashboard.budgets.length}
          sync={app.hydration.sync}
          palette={palette}
          onSelectTab={handleSelectTab}
        />
      )}

      {activeTab === 'settings' && (
        <SettingsView
          platform="mobile"
          hydration={app.hydration}
          palette={palette}
          onToggleTheme={actions.handleToggleTheme}
          onSaveDisplayName={app.saveDisplayName}
          onUpdateAiSettings={app.updateAiSettings}
          onOpenConnectDrive={actions.handleOpenConnectDrive}
          onSyncNow={app.syncNow}
          onSetAutoSync={app.setAutoSync}
          onResolveConflict={app.resolveSyncConflict}
          onDisconnectDrive={app.disconnectGoogleDrive}
          onFactoryReset={app.factoryReset}
          syncPhase={app.syncPhase}
        />
      )}

      <MobileBottomNav
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        onPressCenterAction={handleOpenQuick}
        onLongPressVoice={actions.handleVoiceEntry}
        palette={palette}
      />

      <MobileQuickActionSheet
        open={quickOpen}
        onClose={handleCloseQuick}
        onManualEntry={actions.handleNewExpense}
        onVoiceEntry={actions.handleVoiceEntry}
        onTransfer={actions.handleNewTransferBlank}
        palette={palette}
      />

      <ShellModalsHost platform="mobile" app={app} modals={modals} palette={palette} />
    </div>
  );
}
