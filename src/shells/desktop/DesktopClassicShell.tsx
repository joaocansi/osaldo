import { useMemo, useState } from 'react';
import { saldoApi } from '../../api/bridge';
import type {
  CardInvoiceSummary,
  FinanceAccount,
  FinanceBudget,
  FinanceTransaction,
  TransactionType,
  VoiceEntryDraft,
} from '../../api/types';
import { DESKTOP_TABS, DesktopMenuBar, type DesktopTabId } from '../../components/desktop/DesktopMenuBar';
import { DesktopStatusBar } from '../../components/desktop/DesktopStatusBar';
import { useAnalyticsRange } from '../../hooks/useAnalyticsRange';
import { useKeyboardShortcuts } from '../../hooks/useKeyboardShortcuts';
import type { useSaldoApp } from '../../hooks/useSaldoApp';
import { AccountModal } from '../../modals/AccountModal';
import { BudgetModal } from '../../modals/BudgetModal';
import { DriveSyncModal } from '../../modals/DriveSyncModal';
import { InvoicePaymentModal } from '../../modals/InvoicePaymentModal';
import { ScopeConfirmModal } from '../../modals/ScopeConfirmModal';
import { TransactionModal } from '../../modals/TransactionModal';
import { VoiceEntryModal } from '../../modals/VoiceEntryModal';
import type { ClassicPalette } from '../../theme/classicTokens';
import { AccountDetailPanel } from './AccountDetailPanel';
import { AccountsTab } from './AccountsTab';
import { AnalyticsTab } from './AnalyticsTab';
import { BudgetsTab } from './BudgetsTab';
import { CardsTab } from './CardsTab';
import { ConsultasTab } from './ConsultasTab';
import { FixedTab } from './FixedTab';
import { RazaoTab } from './RazaoTab';
import { SettingsTab } from './SettingsTab';

interface DesktopClassicShellProps {
  app: ReturnType<typeof useSaldoApp>;
  palette: ClassicPalette;
}

/**
 * Thin Desktop Classic Shell aggregator composing menu bar, active feature tab,
 * bottom status bar, keyboard shortcuts, and desktop dialogs.
 */
export function DesktopClassicShell({ app, palette }: DesktopClassicShellProps) {
  const [activeTab, setActiveTab] = useState<DesktopTabId>('razao');
  const [detailAccountId, setDetailAccountId] = useState<string | null>(null);

  // Modal states
  const [txModal, setTxModal] = useState<{
    open: boolean;
    initialType?: TransactionType;
    editing?: FinanceTransaction | null;
    voiceDraft?: VoiceEntryDraft | null;
    defaultAccountId?: string | null;
  }>({ open: false });
  const [voiceOpen, setVoiceOpen] = useState(false);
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

  useKeyboardShortcuts(
    useMemo(
      () => ({
        onSelectTabIndex: (idx) => {
          const tab = DESKTOP_TABS[idx];
          if (tab) {
            setDetailAccountId(null);
            setActiveTab(tab.id);
          }
        },
        onNewTransaction: () => setTxModal({ open: true, initialType: 'expense' }),
        onNewTransfer: () => setTxModal({ open: true, initialType: 'transfer' }),
        onOpenConsultas: () => setActiveTab('consultas'),
      }),
      [],
    ),
  );

  if (!app.hydration || !app.dashboard) return null;

  const detailOverview = detailAccountId
    ? app.dashboard.accountOverviews.find((o) => o.account.id === detailAccountId) ?? null
    : null;
  const detailTxs = detailAccountId
    ? app.dashboard.ledgerRows
        .map((r) => r.tx)
        .filter((t) => t.accountId === detailAccountId || t.targetAccountId === detailAccountId)
    : [];

  const handleExportCsv = async () => {
    const csv = await saldoApi.exportCsv(app.monthKey);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `saldo-${app.monthKey}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', width: '100%', height: '100%', background: palette.bg, color: palette.ink }}>
      <DesktopMenuBar
        activeTab={activeTab}
        onSelectTab={(t) => {
          setDetailAccountId(null);
          setActiveTab(t);
        }}
        onToggleTheme={() => void app.toggleTheme()}
        palette={palette}
      />

      {app.error && (
        <div style={{ padding: '6px 14px', background: palette.redBg, borderBottom: `1px solid ${palette.red}`, color: palette.red, fontSize: 12, display: 'flex', justifyContent: 'space-between' }}>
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
          monthKey={app.monthKey}
          palette={palette}
          onBack={() => setDetailAccountId(null)}
          onEditAccount={(acc) => setAccModal({ open: true, mode: 'account', editing: acc })}
          onNewInAccount={(accId) => setTxModal({ open: true, initialType: 'expense', defaultAccountId: accId })}
          onTogglePaid={(tx) => void app.toggleTransactionPaid(tx)}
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
          onOpenAccountDetail={(acc) => {
            if (acc.kind === 'card') setActiveTab('cards');
            else setDetailAccountId(acc.id);
          }}
          onNewTransaction={() => setTxModal({ open: true, initialType: 'expense' })}
          onVoiceEntry={() => setVoiceOpen(true)}
          onTransfer={() => setTxModal({ open: true, initialType: 'transfer' })}
          onNewAccount={() => setAccModal({ open: true, mode: 'account' })}
          onOpenConsultas={() => setActiveTab('consultas')}
          onExportCsv={() => void handleExportCsv()}
          onTogglePaid={(tx) => void app.toggleTransactionPaid(tx)}
          onEditTx={(tx) => setTxModal({ open: true, editing: tx })}
          onDeleteTx={(tx) => {
            if (tx.seriesId || tx.installmentGroupId) setPendingDelete(tx);
            else void app.deleteTransaction(tx, 'onlyThis');
          }}
        />
      ) : activeTab === 'accounts' ? (
        <AccountsTab
          overviews={app.dashboard.accountOverviews}
          monthKey={app.monthKey}
          palette={palette}
          onChangeMonth={app.setMonthKey}
          onNewAccount={() => setAccModal({ open: true, mode: 'account' })}
          onTransfer={() => setTxModal({ open: true, initialType: 'transfer' })}
          onOpenDetail={(ov) => setDetailAccountId(ov.account.id)}
          onEditAccount={(acc) => setAccModal({ open: true, mode: 'account', editing: acc })}
        />
      ) : activeTab === 'cards' ? (
        <CardsTab
          summaries={app.dashboard.cardSummaries}
          accounts={app.hydration.accounts}
          monthKey={app.monthKey}
          palette={palette}
          onChangeMonth={app.setMonthKey}
          onNewCard={() => setAccModal({ open: true, mode: 'card' })}
          onPayInvoice={(s) => setPaySummary(s)}
          onEditCard={(c) => setAccModal({ open: true, mode: 'card', editing: c })}
        />
      ) : activeTab === 'fixed' ? (
        <FixedTab
          rows={app.dashboard.fixedAndInstallmentRows}
          accounts={app.hydration.accounts}
          monthKey={app.monthKey}
          palette={palette}
          onChangeMonth={app.setMonthKey}
          onNewFixed={() => setTxModal({ open: true, initialType: 'expense' })}
          onTogglePaid={(tx) => void app.toggleTransactionPaid(tx)}
        />
      ) : activeTab === 'budgets' ? (
        <BudgetsTab
          budgets={app.dashboard.budgets}
          monthKey={app.monthKey}
          palette={palette}
          onChangeMonth={app.setMonthKey}
          onNewBudget={() => setBudgetModal({ open: true })}
          onEditBudget={(b) => setBudgetModal({ open: true, editing: b })}
          onDeleteBudget={(id) => void app.deleteBudget(id)}
        />
      ) : activeTab === 'analytics' ? (
        <AnalyticsTab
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
        />
      ) : activeTab === 'consultas' ? (
        <ConsultasTab monthKey={app.monthKey} palette={palette} onChangeMonth={app.setMonthKey} />
      ) : (
        <SettingsTab
          hydration={app.hydration}
          palette={palette}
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

      <DesktopStatusBar sync={app.hydration.sync} palette={palette} />

      {/* Modals */}
      <TransactionModal
        open={txModal.open}
        platform="desktop"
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

      <VoiceEntryModal
        open={voiceOpen}
        platform="desktop"
        palette={palette}
        accounts={app.hydration.accounts}
        onClose={() => setVoiceOpen(false)}
        onConfirmDirect={app.createTransaction}
        onOpenInForm={(draft) => setTxModal({ open: true, voiceDraft: draft })}
      />

      <AccountModal
        open={accModal.open}
        platform="desktop"
        palette={palette}
        mode={accModal.mode}
        editing={accModal.editing}
        onClose={() => setAccModal({ open: false, mode: 'account' })}
        onSave={app.saveAccount}
        onDelete={app.deleteAccount}
      />

      <BudgetModal
        open={budgetModal.open}
        platform="desktop"
        palette={palette}
        editing={budgetModal.editing}
        onClose={() => setBudgetModal({ open: false })}
        onSave={app.saveBudget}
      />

      <InvoicePaymentModal
        open={Boolean(paySummary)}
        platform="desktop"
        palette={palette}
        summary={paySummary}
        cashOverviews={app.dashboard.accountOverviews}
        onClose={() => setPaySummary(null)}
        onPay={app.payCardInvoice}
      />

      <DriveSyncModal
        open={driveModalOpen}
        platform="desktop"
        palette={palette}
        onClose={() => setDriveModalOpen(false)}
        onConnect={app.connectGoogleDrive}
      />

      <ScopeConfirmModal
        open={Boolean(pendingDelete)}
        platform="desktop"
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
        platform="desktop"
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
