import { AccountModal } from '../../modals/AccountModal';
import { AiActionReviewModal } from '../../modals/AiActionReviewModal';
import { BudgetModal } from '../../modals/BudgetModal';
import { DriveSyncModal } from '../../modals/DriveSyncModal';
import { InvoicePaymentModal } from '../../modals/InvoicePaymentModal';
import { ScopeConfirmModal } from '../../modals/ScopeConfirmModal';
import { TransactionModal } from '../../modals/TransactionModal';
import { VoiceEntryModal } from '../../modals/VoiceEntryModal';
import type { ClassicPalette } from '../../theme/classicTokens';
import type { SaldoAppController, ShellModalsController } from './useShellModals';

interface ShellModalsHostProps {
  platform: 'desktop' | 'mobile';
  app: SaldoAppController;
  modals: ShellModalsController;
  palette: ClassicPalette;
  onAiReviewFinished?: (summary: { confirmed: number; denied: number }) => void;
}

/**
 * Unified modal host shared by `DesktopClassicShell` and `MobileClassicShell`.
 * Renders all adaptive modals (Dialog on Desktop, SwipeableDrawer on Mobile)
 * from a single declarative component.
 */
export function ShellModalsHost({
  platform,
  app,
  modals,
  palette,
  onAiReviewFinished,
}: ShellModalsHostProps) {
  if (!app.hydration || !app.dashboard) return null;

  const { state, actions, hostCallbacks } = modals;

  return (
    <>
      <TransactionModal
        open={state.txModal.open}
        platform={platform}
        palette={palette}
        accounts={app.hydration.accounts}
        initialType={state.txModal.initialType}
        initialMode={state.txModal.initialMode}
        recurringOnly={state.txModal.recurringOnly}
        initialDate={state.txModal.initialDate}
        editingTx={state.txModal.editing}
        voiceDraft={state.txModal.voiceDraft}
        defaultAccountId={state.txModal.defaultAccountId}
        onClose={hostCallbacks.handleCloseTxModal}
        onSubmitNew={app.createTransaction}
        onSubmitEdit={hostCallbacks.handleSubmitEditTx}
      />

      <VoiceEntryModal
        open={state.voiceOpen}
        platform={platform}
        palette={palette}
        accounts={app.hydration.accounts}
        onClose={hostCallbacks.handleCloseVoice}
        onConfirmDirect={app.createTransaction}
        onOpenInForm={hostCallbacks.handleVoiceOpenInForm}
        onReviewAiPlan={actions.handleOpenAiPlan}
      />

      <AiActionReviewModal
        open={Boolean(state.aiPlan)}
        platform={platform}
        palette={palette}
        plan={state.aiPlan}
        accounts={app.hydration.accounts}
        onClose={hostCallbacks.handleCloseAiPlan}
        onCreateTransaction={app.createTransaction}
        onSaveAccount={app.saveAccount}
        onSaveBudget={app.saveBudget}
        onFinished={onAiReviewFinished}
      />

      <AccountModal
        open={state.accModal.open}
        platform={platform}
        palette={palette}
        mode={state.accModal.mode}
        editing={state.accModal.editing}
        onClose={hostCallbacks.handleCloseAccModal}
        onSave={app.saveAccount}
        onDelete={app.deleteAccount}
      />

      <BudgetModal
        open={state.budgetModal.open}
        platform={platform}
        palette={palette}
        editing={state.budgetModal.editing}
        onClose={hostCallbacks.handleCloseBudgetModal}
        onSave={app.saveBudget}
      />

      <InvoicePaymentModal
        open={Boolean(state.paySummary)}
        platform={platform}
        palette={palette}
        summary={state.paySummary}
        cashOverviews={app.dashboard.accountOverviews}
        onClose={hostCallbacks.handleClosePayModal}
        onPay={app.payCardInvoice}
      />

      <DriveSyncModal
        open={state.driveModalOpen}
        platform={platform}
        palette={palette}
        onClose={hostCallbacks.handleCloseDriveModal}
        onConnect={app.connectGoogleDrive}
      />

      <ScopeConfirmModal
        open={Boolean(state.pendingDelete)}
        platform={platform}
        palette={palette}
        actionLabel="Excluir"
        itemName={state.pendingDelete?.name ?? ''}
        onClose={hostCallbacks.handleClosePendingDelete}
        onSelect={hostCallbacks.handleConfirmDeleteScope}
      />

      <ScopeConfirmModal
        open={Boolean(state.pendingEdit)}
        platform={platform}
        palette={palette}
        actionLabel="Alterar"
        itemName={state.pendingEdit?.target.name ?? ''}
        onClose={hostCallbacks.handleClosePendingEdit}
        onSelect={hostCallbacks.handleConfirmEditScope}
      />
    </>
  );
}
