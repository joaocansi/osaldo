import { useState } from 'react';
import type {
  CardInvoiceSummary,
  FinanceAccount,
  FinanceBudget,
  FinanceTransaction,
  TransactionType,
  VoiceEntryDraft,
} from '../../api/types';
import { MobileBottomNav, type MobileMainTab } from '../../components/mobile/MobileBottomNav';
import { MobileHeader } from '../../components/mobile/MobileHeader';
import { MobileQuickActionSheet } from '../../components/mobile/MobileQuickActionSheet';
import { useAnalyticsRange } from '../../hooks/useAnalyticsRange';
import type { useSaldoApp } from '../../hooks/useSaldoApp';
import { AccountModal } from '../../modals/AccountModal';
import { BudgetModal } from '../../modals/BudgetModal';
import { DriveSyncModal } from '../../modals/DriveSyncModal';
import { InvoicePaymentModal } from '../../modals/InvoicePaymentModal';
import { ScopeConfirmModal } from '../../modals/ScopeConfirmModal';
import { TransactionModal } from '../../modals/TransactionModal';
import { VoiceEntryModal } from '../../modals/VoiceEntryModal';
import type { ClassicPalette } from '../../theme/classicTokens';
import { MobileAccountsView } from './MobileAccountsView';
import { MobileAnalyticsView } from './MobileAnalyticsView';
import { MobileCardsView } from './MobileCardsView';
import { MobileConsultasView } from './MobileConsultasView';
import { MobileFixedView } from './MobileFixedView';
import { MobileMoreView } from './MobileMoreView';
import { MobileRazaoView } from './MobileRazaoView';
import { MobileSettingsView } from './MobileSettingsView';

interface MobileClassicShellProps {
  app: ReturnType<typeof useSaldoApp>;
  palette: ClassicPalette;
}

/**
 * Thin Mobile Classic Shell aggregator:
 * - Hides the month selector on non-temporal views (`Mais` and `Configurações`)
 * - Keeps `Análises & Metas` integrated inside the main shell (Header + Bottom Bar)
 * - Wires the center `+` action to Quick Menu (Voice Microphone / Manual / Transfer)
 *   and long-press directly into Microphone capture
 */
export function MobileClassicShell({ app, palette }: MobileClassicShellProps) {
  const [activeTab, setActiveTab] = useState<MobileMainTab>('razao');
  const [quickOpen, setQuickOpen] = useState(false);
  const [voiceOpen, setVoiceOpen] = useState(false);

  const [txModal, setTxModal] = useState<{
    open: boolean;
    initialType?: TransactionType;
    editing?: FinanceTransaction | null;
    voiceDraft?: VoiceEntryDraft | null;
    defaultAccountId?: string | null;
  }>({ open: false });
  const [accModal, setAccModal] = useState<{ open: boolean; mode: 'account' | 'card'; editing?: FinanceAccount | null }>({ open: false, mode: 'account' });
  const [budgetModal, setBudgetModal] = useState<{ open: boolean; editing?: FinanceBudget | null }>({ open: false });
  const [paySummary, setPaySummary] = useState<CardInvoiceSummary | null>(null);
  const [driveModalOpen, setDriveModalOpen] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<FinanceTransaction | null>(null);
  const [pendingEdit, setPendingEdit] = useState<{
    target: FinanceTransaction;
    patch: Parameters<typeof app.updateTransaction>[1];
  } | null>(null);

  const range = useAnalyticsRange(app.monthKey, app.dashboard?.ledgerRows.length ?? 0);

  if (!app.hydration || !app.dashboard) return null;

  // Month switcher is hidden on System Menu (`more`) and `settings` as requested!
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
        onOpenSettings={() => setActiveTab('settings')}
        onToggleTheme={() => void app.toggleTheme()}
        palette={palette}
      />

      {app.error && (
        <div style={{ padding: '7px 12px', background: palette.redBg, borderBottom: `1px solid ${palette.red}`, color: palette.red, fontSize: 12, display: 'flex', justifyContent: 'space-between' }}>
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
          onTransfer={() => setTxModal({ open: true, initialType: 'transfer' })}
          onOpenConsultas={() => setActiveTab('consultas')}
          onOpenAnalytics={() => setActiveTab('analytics')}
          onTogglePaid={(tx) => void app.toggleTransactionPaid(tx)}
          onEditTx={(tx) => setTxModal({ open: true, editing: tx })}
          onDeleteTx={(tx) => {
            if (tx.seriesId || tx.installmentGroupId) setPendingDelete(tx);
            else void app.deleteTransaction(tx, 'onlyThis');
          }}
        />
      )}

      {activeTab === 'accounts' && (
        <MobileAccountsView
          overviews={app.dashboard.accountOverviews}
          ledgerTransactions={app.dashboard.ledgerRows.map((r) => r.tx)}
          palette={palette}
          onNewAccount={() => setAccModal({ open: true, mode: 'account' })}
          onTransfer={() => setTxModal({ open: true, initialType: 'transfer' })}
          onEditAccount={(acc) => setAccModal({ open: true, mode: 'account', editing: acc })}
          onNewInAccount={(accId) => setTxModal({ open: true, initialType: 'expense', defaultAccountId: accId })}
          onTogglePaid={(tx) => void app.toggleTransactionPaid(tx)}
        />
      )}

      {activeTab === 'cards' && (
        <MobileCardsView
          summaries={app.dashboard.cardSummaries}
          accounts={app.hydration.accounts}
          palette={palette}
          onNewCard={() => setAccModal({ open: true, mode: 'card' })}
          onPayInvoice={(s) => setPaySummary(s)}
          onEditCard={(c) => setAccModal({ open: true, mode: 'card', editing: c })}
        />
      )}

      {activeTab === 'analytics' && (
        <MobileAnalyticsView
          preset={range.preset}
          onSelectPreset={range.setPreset}
          startMonth={range.startMonth}
          endMonth={range.endMonth}
          customStart={range.customStart}
          customEnd={range.customEnd}
          onChangeCustomStart={range.setCustomStart}
          onChangeCustomEnd={range.setCustomEnd}
          report={range.report}
          palette={palette}
          onNewBudget={() => setBudgetModal({ open: true })}
          onEditBudget={(b) => setBudgetModal({ open: true, editing: b })}
          onDeleteBudget={(id) => void app.deleteBudget(id)}
        />
      )}

      {activeTab === 'fixed' && (
        <MobileFixedView
          rows={app.dashboard.fixedAndInstallmentRows}
          accounts={app.hydration.accounts}
          palette={palette}
          onNewFixed={() => setTxModal({ open: true, initialType: 'expense' })}
          onTogglePaid={(tx) => void app.toggleTransactionPaid(tx)}
        />
      )}

      {activeTab === 'consultas' && (
        <MobileConsultasView monthKey={app.monthKey} palette={palette} />
      )}

      {activeTab === 'more' && (
        <MobileMoreView
          fixedCount={app.dashboard.fixedAndInstallmentRows.length}
          budgetsCount={app.dashboard.budgets.length}
          sync={app.hydration.sync}
          palette={palette}
          onSelectTab={setActiveTab}
        />
      )}

      {activeTab === 'settings' && (
        <MobileSettingsView
          hydration={app.hydration}
          palette={palette}
          onBackToMore={() => setActiveTab('more')}
          onToggleTheme={() => void app.toggleTheme()}
          onSaveDisplayName={app.saveDisplayName}
          onUpdateAiSettings={app.updateAiSettings}
          onOpenConnectDrive={() => setDriveModalOpen(true)}
          onSyncNow={app.syncNow}
          onDisconnectDrive={app.disconnectGoogleDrive}
          onFactoryReset={app.factoryReset}
          onSeedDemoData={app.seedDemoData}
        />
      )}

      <MobileBottomNav
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onPressCenterAction={() => setQuickOpen(true)}
        onLongPressVoice={() => setVoiceOpen(true)}
        palette={palette}
      />

      {/* Mobile Bottom Sheets */}
      <MobileQuickActionSheet
        open={quickOpen}
        onClose={() => setQuickOpen(false)}
        onManualEntry={() => setTxModal({ open: true, initialType: 'expense' })}
        onVoiceEntry={() => setVoiceOpen(true)}
        onTransfer={() => setTxModal({ open: true, initialType: 'transfer' })}
        palette={palette}
      />

      <VoiceEntryModal
        open={voiceOpen}
        platform="mobile"
        palette={palette}
        accounts={app.hydration.accounts}
        onClose={() => setVoiceOpen(false)}
        onConfirmDirect={app.createTransaction}
        onOpenInForm={(draft) => setTxModal({ open: true, voiceDraft: draft })}
      />

      <TransactionModal
        open={txModal.open}
        platform="mobile"
        palette={palette}
        accounts={app.hydration.accounts}
        initialType={txModal.initialType}
        editingTx={txModal.editing}
        voiceDraft={txModal.voiceDraft}
        defaultAccountId={txModal.defaultAccountId}
        onClose={() => setTxModal({ open: false })}
        onSubmitNew={app.createTransaction}
        onSubmitEdit={async (target, patch) => {
          if (target.seriesId || target.installmentGroupId) {
            setPendingEdit({ target, patch });
          } else {
            await app.updateTransaction(target, patch, 'onlyThis');
          }
        }}
      />

      <AccountModal
        open={accModal.open}
        platform="mobile"
        palette={palette}
        mode={accModal.mode}
        editing={accModal.editing}
        onClose={() => setAccModal({ open: false, mode: 'account' })}
        onSave={app.saveAccount}
        onDelete={app.deleteAccount}
      />

      <BudgetModal
        open={budgetModal.open}
        platform="mobile"
        palette={palette}
        editing={budgetModal.editing}
        onClose={() => setBudgetModal({ open: false })}
        onSave={app.saveBudget}
      />

      <InvoicePaymentModal
        open={Boolean(paySummary)}
        platform="mobile"
        palette={palette}
        summary={paySummary}
        cashOverviews={app.dashboard.accountOverviews}
        onClose={() => setPaySummary(null)}
        onPay={app.payCardInvoice}
      />

      <DriveSyncModal
        open={driveModalOpen}
        platform="mobile"
        palette={palette}
        onClose={() => setDriveModalOpen(false)}
        onConnect={app.connectGoogleDrive}
      />

      <ScopeConfirmModal
        open={Boolean(pendingDelete)}
        platform="mobile"
        palette={palette}
        actionLabel="Excluir"
        itemName={pendingDelete?.name ?? ''}
        onClose={() => setPendingDelete(null)}
        onSelect={async (scope) => {
          if (pendingDelete) await app.deleteTransaction(pendingDelete, scope);
          setPendingDelete(null);
        }}
      />

      <ScopeConfirmModal
        open={Boolean(pendingEdit)}
        platform="mobile"
        palette={palette}
        actionLabel="Alterar"
        itemName={pendingEdit?.target.name ?? ''}
        onClose={() => setPendingEdit(null)}
        onSelect={async (scope) => {
          if (pendingEdit) await app.updateTransaction(pendingEdit.target, pendingEdit.patch, scope);
          setPendingEdit(null);
        }}
      />
    </div>
  );
}
