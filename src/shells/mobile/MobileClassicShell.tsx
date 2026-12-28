import Alert from '@mui/material/Alert';
import Snackbar from '@mui/material/Snackbar';
import { useCallback, useEffect, useMemo, useState } from 'react';
import type { FinanceTransaction } from '../../api/types';
import { MobileBottomNav, type MobileMainTab } from '../../components/mobile/MobileBottomNav';
import { MobileHeader } from '../../components/mobile/MobileHeader';
import { MobileVoiceFab } from '../../components/mobile/MobileVoiceFab';
import { prefetchDefaultAnalytics } from '../../hooks/useAnalyticsRange';
import { useMobileBackHandler } from '../../hooks/useMobileBackHandler';
import { blurActiveElement, useMobileViewport } from '../../hooks/useMobileViewport';
import { usePushToTalk } from '../../hooks/usePushToTalk';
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
  const [toast, setToast] = useState<{ message: string; severity: 'success' | 'error' } | null>(null);

  const showToast = useCallback((message: string, severity: 'success' | 'error' = 'success') => {
    setToast({ message, severity });
  }, []);

  const { keyboardOpen } = useMobileViewport(true);
  const mobileApp = useMemo(
    () => ({
      ...app,
      createTransaction: async (...args: Parameters<typeof app.createTransaction>) => {
        await app.createTransaction(...args);
        triggerHaptic('confirm');
        showToast('Lançamento salvo.');
      },
      updateTransaction: async (...args: Parameters<typeof app.updateTransaction>) => {
        await app.updateTransaction(...args);
        triggerHaptic('confirm');
        showToast('Lançamento atualizado.');
      },
      deleteTransaction: async (...args: Parameters<typeof app.deleteTransaction>) => {
        await app.deleteTransaction(...args);
        triggerHaptic('medium');
        showToast('Lançamento excluído.');
      },
      saveAccount: async (...args: Parameters<typeof app.saveAccount>) => {
        await app.saveAccount(...args);
        triggerHaptic('confirm');
        showToast('Conta salva.');
      },
      saveBudget: async (...args: Parameters<typeof app.saveBudget>) => {
        await app.saveBudget(...args);
        triggerHaptic('confirm');
        showToast('Meta salva.');
      },
      payCardInvoice: async (...args: Parameters<typeof app.payCardInvoice>) => {
        await app.payCardInvoice(...args);
        triggerHaptic('confirm');
        showToast('Pagamento registrado.');
      },
    }),
    [app, showToast],
  );
  const modals = useShellModals(mobileApp);
  const { actions } = modals;

  const ptt = usePushToTalk({
    onPlanReady: actions.handleOpenAiPlan,
    onFallbackManualVoice: actions.handleVoiceEntry,
    onNotice: useCallback((msg: string) => showToast(msg, 'success'), [showToast]),
    onError: useCallback((msg: string) => showToast(msg, 'error'), [showToast]),
  });

  const handleAiReviewFinished = useCallback(
    ({ confirmed, denied }: { confirmed: number; denied: number }) => {
      if (confirmed > 0) {
        const label = confirmed === 1 ? '1 item criado.' : `${confirmed} itens criados.`;
        showToast(denied > 0 ? `${label} (${denied} negados)` : label, 'success');
      } else if (denied > 0) {
        showToast('Nenhum item criado.', 'success');
      }
    },
    [showToast],
  );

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
  const handlePressCenterNew = useCallback(() => {
    blurActiveElement();
    actions.handleNewExpense();
  }, [actions.handleNewExpense]);
  const handleVoiceShortTapHint = useCallback(() => {
    showToast('Segure o botão de microfone para falar e solte para enviar.', 'success');
  }, [showToast]);

  const handleTogglePaidWithFeedback = useCallback(
    (tx: FinanceTransaction) => {
      triggerHaptic('confirm');
      actions.handleTogglePaid(tx);
      const nextPaid = tx.status !== 'paid';
      showToast(
        nextPaid
          ? tx.type === 'income'
            ? 'Marcado como recebido.'
            : 'Marcado como pago.'
          : 'Marcado como pendente.',
      );
    },
    [actions.handleTogglePaid, showToast],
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
    <div className="flex h-full w-full flex-col bg-saldo-bg text-saldo-ink">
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
        <div className="flex justify-between border-b border-saldo-border bg-saldo-red-bg px-3 py-[7px] text-xs text-saldo-red">
          <span>{app.error}</span>
          <button
            type="button"
            onClick={app.clearError}
            className="cursor-pointer border-0 bg-transparent font-bold text-saldo-red"
          >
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

      {app.hydration.ai.voiceEnabled &&
        !keyboardOpen &&
        activeTab !== 'settings' &&
        activeTab !== 'consultas' && (
          <MobileVoiceFab
            elevated={activeTab === 'razao'}
            hasNativeOrWebSpeech={ptt.hasNativeOrWebSpeech}
            recording={ptt.recording}
            processing={ptt.processing}
            cancelledBySlide={ptt.cancelledBySlide}
            elapsedSec={ptt.elapsedSec}
            liveTranscript={ptt.liveTranscript}
            onStartVoiceHold={ptt.startRecording}
            onUpdateVoiceDrag={ptt.setCancelledBySlide}
            onReleaseVoiceHold={(cancelled) => void ptt.releaseAndProcess(cancelled)}
            onShortTapHint={handleVoiceShortTapHint}
          />
        )}

      {!keyboardOpen && (
        <MobileBottomNav
          activeTab={activeTab}
          onSelectTab={handleSelectTab}
          onPressCenterAction={handlePressCenterNew}
          palette={palette}
        />
      )}

      <ShellModalsHost
        platform="mobile"
        app={mobileApp}
        modals={modals}
        palette={palette}
        onAiReviewFinished={handleAiReviewFinished}
      />

      <Snackbar
        open={Boolean(toast)}
        autoHideDuration={toast?.severity === 'error' ? 4200 : 2400}
        onClose={() => setToast(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
        sx={{ bottom: { xs: keyboardOpen ? 12 : 68 } }}
      >
        <Alert
          severity={toast?.severity ?? 'success'}
          variant="outlined"
          onClose={() => setToast(null)}
          sx={{
            bgcolor: toast?.severity === 'error' ? palette.redBg : palette.greenBg,
            color: toast?.severity === 'error' ? palette.red : palette.green,
            borderColor: toast?.severity === 'error' ? palette.redBorder : palette.greenBorder,
            fontSize: 12,
            fontWeight: 600,
          }}
        >
          {toast?.message}
        </Alert>
      </Snackbar>
    </div>
  );
}
