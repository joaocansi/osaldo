import { useCallback, useState } from 'react';
import type {
  AiVoicePlanResponse,
  CardInvoiceSummary,
  FinanceAccount,
  FinanceBudget,
  FinanceTransaction,
  FixedViewMode,
  RecurrenceMode,
  TransactionType,
  VoiceEntryDraft,
} from '../../api/types';
import type { useSaldoApp } from '../../hooks/useSaldoApp';

export type SaldoAppController = ReturnType<typeof useSaldoApp>;

export interface TxModalState {
  open: boolean;
  initialType?: TransactionType;
  initialMode?: RecurrenceMode;
  recurringOnly?: boolean;
  initialDate?: string | null;
  editing?: FinanceTransaction | null;
  voiceDraft?: VoiceEntryDraft | null;
  defaultAccountId?: string | null;
}

export interface AccModalState {
  open: boolean;
  mode: 'account' | 'card';
  editing?: FinanceAccount | null;
}

export interface BudgetModalState {
  open: boolean;
  editing?: FinanceBudget | null;
}

export interface PendingEditState {
  target: FinanceTransaction;
  patch: Parameters<SaldoAppController['updateTransaction']>[1];
}

/**
 * Shared modal state & permanently stable action callbacks used by both
 * `DesktopClassicShell` and `MobileClassicShell`.
 * Keeps modal orchestration in one place so opening sheets/dialogs never
 * forces redundant re-renders of inactive views.
 */
export function useShellModals(app: SaldoAppController) {
  const [txModal, setTxModal] = useState<TxModalState>({ open: false });
  const [voiceOpen, setVoiceOpen] = useState(false);
  const [accModal, setAccModal] = useState<AccModalState>({ open: false, mode: 'account' });
  const [budgetModal, setBudgetModal] = useState<BudgetModalState>({ open: false });
  const [paySummary, setPaySummary] = useState<CardInvoiceSummary | null>(null);
  const [driveModalOpen, setDriveModalOpen] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<FinanceTransaction | null>(null);
  const [pendingEdit, setPendingEdit] = useState<PendingEditState | null>(null);
  const [aiPlan, setAiPlan] = useState<AiVoicePlanResponse | null>(null);

  const handleToggleTheme = useCallback(() => {
    void app.toggleTheme();
  }, [app.toggleTheme]);

  const handleNewExpense = useCallback(() => setTxModal({ open: true, initialType: 'expense' }), []);
  const handleVoiceEntry = useCallback(() => setVoiceOpen(true), []);
  const handleNewTransfer = useCallback(
    (sourceId?: string) =>
      setTxModal({ open: true, initialType: 'transfer', defaultAccountId: sourceId ?? null }),
    [],
  );
  const handleNewTransferBlank = useCallback(
    () => setTxModal({ open: true, initialType: 'transfer' }),
    [],
  );
  const handleNewAccount = useCallback(() => setAccModal({ open: true, mode: 'account' }), []);
  const handleNewCard = useCallback(() => setAccModal({ open: true, mode: 'card' }), []);
  const handleEditAccount = useCallback(
    (acc: FinanceAccount) => setAccModal({ open: true, mode: 'account', editing: acc }),
    [],
  );
  const handleEditCard = useCallback(
    (card: FinanceAccount) => setAccModal({ open: true, mode: 'card', editing: card }),
    [],
  );
  const handleNewInAccount = useCallback(
    (accId: string) => setTxModal({ open: true, initialType: 'expense', defaultAccountId: accId }),
    [],
  );
  const handleTransferFromAccount = useCallback(
    (accId: string) => setTxModal({ open: true, initialType: 'transfer', defaultAccountId: accId }),
    [],
  );
  const handleNewFixed = useCallback((opts?: { mode?: 'recurring' | 'installment'; date?: string }) => {
    setTxModal({
      open: true,
      initialType: 'expense',
      initialMode: opts?.mode ?? 'recurring',
      recurringOnly: true,
      initialDate: opts?.date ?? null,
    });
  }, []);
  const handleNewBudget = useCallback(() => setBudgetModal({ open: true }), []);
  const handleEditBudget = useCallback(
    (budget: FinanceBudget) => setBudgetModal({ open: true, editing: budget }),
    [],
  );
  const handleDeleteBudget = useCallback(
    (id: string) => {
      void app.deleteBudget(id);
    },
    [app.deleteBudget],
  );
  const handleChangeFixedViewMode = useCallback(
    (mode: FixedViewMode) => {
      void app.updateFixedViewMode(mode);
    },
    [app.updateFixedViewMode],
  );
  const handleOpenConnectDrive = useCallback(() => setDriveModalOpen(true), []);
  const handlePayInvoice = useCallback((summary: CardInvoiceSummary) => setPaySummary(summary), []);

  const handleTogglePaid = useCallback(
    (tx: FinanceTransaction) => {
      void app.toggleTransactionPaid(tx);
    },
    [app.toggleTransactionPaid],
  );
  const handleEditTx = useCallback(
    (tx: FinanceTransaction) => setTxModal({ open: true, editing: tx }),
    [],
  );
  const handleDeleteTx = useCallback(
    (tx: FinanceTransaction) => {
      if (tx.seriesId || tx.installmentGroupId) setPendingDelete(tx);
      else void app.deleteTransaction(tx, 'onlyThis');
    },
    [app.deleteTransaction],
  );

  // Close & submit callbacks
  const handleCloseTxModal = useCallback(() => setTxModal({ open: false }), []);
  const handleSubmitEditTx = useCallback(
    async (
      target: FinanceTransaction,
      patch: Parameters<SaldoAppController['updateTransaction']>[1],
    ) => {
      if (target.seriesId || target.installmentGroupId) {
        setPendingEdit({ target, patch });
      } else {
        await app.updateTransaction(target, patch, 'onlyThis');
      }
    },
    [app.updateTransaction],
  );
  const handleCloseVoice = useCallback(() => setVoiceOpen(false), []);
  const handleVoiceOpenInForm = useCallback(
    (draft: VoiceEntryDraft) => setTxModal({ open: true, voiceDraft: draft }),
    [],
  );
  const handleCloseAccModal = useCallback(() => setAccModal({ open: false, mode: 'account' }), []);
  const handleCloseBudgetModal = useCallback(() => setBudgetModal({ open: false }), []);
  const handleClosePayModal = useCallback(() => setPaySummary(null), []);
  const handleCloseDriveModal = useCallback(() => setDriveModalOpen(false), []);
  const handleClosePendingDelete = useCallback(() => setPendingDelete(null), []);
  const handleClosePendingEdit = useCallback(() => setPendingEdit(null), []);
  const handleOpenAiPlan = useCallback((plan: AiVoicePlanResponse) => setAiPlan(plan), []);
  const handleCloseAiPlan = useCallback(() => setAiPlan(null), []);

  const handleConfirmDeleteScope = useCallback(
    async (scope: Parameters<SaldoAppController['deleteTransaction']>[1]) => {
      const target = pendingDelete;
      setPendingDelete(null);
      if (target) await app.deleteTransaction(target, scope);
    },
    [pendingDelete, app.deleteTransaction],
  );

  const handleConfirmEditScope = useCallback(
    async (scope: Parameters<SaldoAppController['updateTransaction']>[2]) => {
      const current = pendingEdit;
      setPendingEdit(null);
      if (current) await app.updateTransaction(current.target, current.patch, scope);
    },
    [pendingEdit, app.updateTransaction],
  );

  return {
    state: {
      txModal,
      voiceOpen,
      accModal,
      budgetModal,
      paySummary,
      driveModalOpen,
      pendingDelete,
      pendingEdit,
      aiPlan,
    },
    actions: {
      handleToggleTheme,
      handleNewExpense,
      handleVoiceEntry,
      handleOpenAiPlan,
      handleNewTransfer,
      handleNewTransferBlank,
      handleNewAccount,
      handleNewCard,
      handleEditAccount,
      handleEditCard,
      handleNewInAccount,
      handleTransferFromAccount,
      handleNewFixed,
      handleNewBudget,
      handleEditBudget,
      handleDeleteBudget,
      handleChangeFixedViewMode,
      handleOpenConnectDrive,
      handlePayInvoice,
      handleTogglePaid,
      handleEditTx,
      handleDeleteTx,
    },
    hostCallbacks: {
      handleCloseTxModal,
      handleSubmitEditTx,
      handleCloseVoice,
      handleVoiceOpenInForm,
      handleCloseAccModal,
      handleCloseBudgetModal,
      handleClosePayModal,
      handleCloseDriveModal,
      handleClosePendingDelete,
      handleClosePendingEdit,
      handleCloseAiPlan,
      handleConfirmDeleteScope,
      handleConfirmEditScope,
    },
  };
}

export type ShellModalsController = ReturnType<typeof useShellModals>;
