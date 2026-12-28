import Alert from '@mui/material/Alert';
import Snackbar from '@mui/material/Snackbar';
import { useCallback, useEffect, useMemo, useState } from 'react';
import type { FinanceTransaction } from '../../api/types';
import { MobileBottomNav, type MobileMainTab } from '../../components/mobile/MobileBottomNav';
import { MobileHeader } from '../../components/mobile/MobileHeader';
import { MobileQuickActionSheet } from '../../components/mobile/MobileQuickActionSheet';
import { prefetchDefaultAnalytics } from '../../hooks/useAnalyticsRange';
import { useMobileBackHandler } from '../../hooks/useMobileBackHandler';
import { blurActiveElement, useMobileViewport } from '../../hooks/useMobileViewport';
import type { useSaldoApp } from '../../hooks/useSaldoApp';
import type { ClassicPalette } from '../../theme/classicTokens';
import { syncAndroidSystemBars, triggerHaptic } from '../../utils/haptics';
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

const MORE_SUBSCREENS = new Set<MobileMainTab>(['analytics', 'fixed', 'consultas', 'settings']);

interface MobileClassicShellProps {
  app: ReturnType<typeof useSaldoApp>;
  palette: ClassicPalette;
}

/**
 * Thin Mobile Classic Shell aggregator:
 * - Drives mobile WebView keyboard viewport handling (`useMobileViewport`) and hides
 *   the bottom navigation bar while the virtual keyboard is open
 * - Syncs Android system status/navigation bar contrast with Saldo Light/Dark themes
 * - Integrates Android native Back gesture navigation across sub-screens and tabs
 * - Provides lightweight confirmation toasts + native haptic feedback for ledger actions
 */
export function MobileClassicShell({ app, palette }: MobileClassicShellProps) {
  const [activeTab, setActiveTab] = useState<MobileMainTab>('razao');
  const [quickOpen, setQuickOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const { keyboardOpen } = useMobileViewport(true);
  const mobileApp = useMemo(
    () => ({
      ...app,
      createTransaction: async (...args: Parameters<typeof app.createTransaction>) => {
        await app.createTransaction(...args);
        triggerHaptic('confirm');
        setToast('Lançamento salvo.');
      },
      updateTransaction: async (...args: Parameters<typeof app.updateTransaction>) => {
        await app.updateTransaction(...args);
        triggerHaptic('confirm');
        setToast('Lançamento atualizado.');
      },
      deleteTransaction: async (...args: Parameters<typeof app.deleteTransaction>) => {
        await app.deleteTransaction(...args);
        triggerHaptic('medium');
        setToast('Lançamento excluído.');
      },
      saveAccount: async (...args: Parameters<typeof app.saveAccount>) => {
        await app.saveAccount(...args);
        triggerHaptic('confirm');
        setToast('Conta salva.');
      },
      saveBudget: async (...args: Parameters<typeof app.saveBudget>) => {
        await app.saveBudget(...args);
        triggerHaptic('confirm');
        setToast('Meta salva.');
      },
      payCardInvoice: async (...args: Parameters<typeof app.payCardInvoice>) => {
        await app.payCardInvoice(...args);
        triggerHaptic('confirm');
        setToast('Pagamento registrado.');
      },
    }),
    [app],
  );
  const modals = useShellModals(mobileApp);
  const { actions } = modals;

  useEffect(() => {
    syncAndroidSystemBars(palette.dark, palette.chrome);
  }, [palette.dark, palette.chrome]);

  useEffect(() => {
    const timer = setTimeout(() => {
      prefetchDefaultAnalytics(app.monthKey, app.revision);
    }, 700);
    return () => clearTimeout(timer);
  }, [app.monthKey, app.revision]);

  // Base shell back-button handler (lowest priority in the LIFO stack):
  // sub-screens inside `Mais` -> return to `Mais`; other main tabs -> return to `Razão`.
  useMobileBackHandler(activeTab !== 'razao', () => {
    blurActiveElement();
    if (MORE_SUBSCREENS.has(activeTab)) {
      setActiveTab('more');
      return true;
    }
    if (activeTab !== 'razao') {
      setActiveTab('razao');
      return true;
    }
    return false;
  });

  const handleSelectTab = useCallback((t: MobileMainTab) => {
    blurActiveElement();
    setActiveTab(t);
  }, []);
  const handleOpenConsultas = useCallback(() => {
    blurActiveElement();
    setActiveTab('consultas');
  }, []);
  const handleOpenAnalytics = useCallback(() => {
    blurActiveElement();
    setActiveTab('analytics');
  }, []);
  const handleOpenSettings = useCallback(() => {
    blurActiveElement();
    setActiveTab('settings');
  }, []);
  const handleOpenQuick = useCallback(() => {
    blurActiveElement();
    setQuickOpen(true);
  }, []);
  const handleCloseQuick = useCallback(() => setQuickOpen(false), []);

  const handleTogglePaidWithFeedback = useCallback(
    (tx: FinanceTransaction) => {
      triggerHaptic('confirm');
      actions.handleTogglePaid(tx);
      const nextPaid = tx.status !== 'paid';
      setToast(
        nextPaid
          ? tx.type === 'income'
            ? 'Marcado como recebido.'
            : 'Marcado como pago.'
          : 'Marcado como pendente.',
      );
    },
    [actions.handleTogglePaid],
  );

  const handleDeleteTxWithFeedback = useCallback(
    (tx: FinanceTransaction) => {
      actions.handleDeleteTx(tx);
    },
    [actions.handleDeleteTx],
  );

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
          onTogglePaid={handleTogglePaidWithFeedback}
          onEditTx={actions.handleEditTx}
          onDeleteTx={handleDeleteTxWithFeedback}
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
          onTogglePaid={handleTogglePaidWithFeedback}
          onEditTx={actions.handleEditTx}
          onDeleteTx={handleDeleteTxWithFeedback}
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
          onDeleteTx={handleDeleteTxWithFeedback}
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
          onTogglePaid={handleTogglePaidWithFeedback}
          onEditTx={actions.handleEditTx}
          onDeleteTx={handleDeleteTxWithFeedback}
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

      {!keyboardOpen && (
        <MobileBottomNav
          activeTab={activeTab}
          onSelectTab={handleSelectTab}
          onPressCenterAction={handleOpenQuick}
          onLongPressVoice={actions.handleVoiceEntry}
          palette={palette}
        />
      )}

      <MobileQuickActionSheet
        open={quickOpen}
        onClose={handleCloseQuick}
        onManualEntry={actions.handleNewExpense}
        onVoiceEntry={actions.handleVoiceEntry}
        onTransfer={actions.handleNewTransferBlank}
        palette={palette}
      />

      <ShellModalsHost platform="mobile" app={mobileApp} modals={modals} palette={palette} />

      <Snackbar
        open={Boolean(toast)}
        autoHideDuration={2400}
        onClose={() => setToast(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
        sx={{ bottom: { xs: keyboardOpen ? 12 : 68 } }}
      >
        <Alert
          severity="success"
          variant="outlined"
          onClose={() => setToast(null)}
          sx={{
            bgcolor: palette.greenBg,
            color: palette.green,
            borderColor: palette.greenBorder,
            fontSize: 12,
            fontWeight: 600,
          }}
        >
          {toast}
        </Alert>
      </Snackbar>
    </div>
  );
}
