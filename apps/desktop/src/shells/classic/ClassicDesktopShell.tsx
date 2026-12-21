import { useEffect, useState } from 'react';
import type {
  CardInvoiceSummary,
  FinanceAccount,
  FinanceTransaction,
  TransactionType,
} from '@saldo/core';
import { classicDarkPalette, classicLightPalette } from '@saldo/design-tokens';
import {
  useBudgets,
  useCashAccounts,
  useCreditCards,
  useLedgerRegister,
  useSaldo,
} from '@saldo/shared-hooks';
import { ClassicAccountDetailView } from './features/ClassicAccountDetailView';
import { ClassicAccountsTab } from './features/ClassicAccountsTab';
import { ClassicAnalyticsTab } from './features/ClassicAnalyticsTab';
import { ClassicBudgetsTab } from './features/ClassicBudgetsTab';
import { ClassicCardsTab } from './features/ClassicCardsTab';
import { ClassicConsultasTab } from './features/ClassicConsultasTab';
import { ClassicFixedTab } from './features/ClassicFixedTab';
import { ClassicRazaoTab } from './features/ClassicRazaoTab';
import { ClassicSettingsTab } from './features/ClassicSettingsTab';
import { CLASSIC_TABS, ClassicMenuBar, type ClassicTabId } from './layout/ClassicMenuBar';
import { ClassicStatusBar } from './layout/ClassicStatusBar';
import { ClassicAccountModal } from './modals/ClassicAccountModal';
import { ClassicBudgetModal } from './modals/ClassicBudgetModal';
import { ClassicInvoicePaymentModal } from './modals/ClassicInvoicePaymentModal';
import { ClassicScopeModal } from './modals/ClassicScopeModal';
import { ClassicTransactionModal } from './modals/ClassicTransactionModal';

/**
 * Thin Ledger Classic Desktop Shell aggregator (Electron + React).
 * Composes menu bar, active tab or individual account/card detail view,
 * status bar, keyboard shortcuts, and isolated modal dialogs.
 */
export function ClassicDesktopShell() {
  const { snapshot, month, store } = useSaldo();
  const { cashAccounts, saveAccount, deleteAccount } = useCashAccounts();
  const { payInvoice } = useCreditCards();
  const { createTransaction, updateTransaction, deleteTransaction } = useLedgerRegister();
  const { saveBudget } = useBudgets();

  const [activeTab, setActiveTab] = useState<ClassicTabId>('ledger');
  const [detailAccountId, setDetailAccountId] = useState<string | null>(null);
  const [txModal, setTxModal] = useState<{
    type?: TransactionType;
    accountId?: string;
    editing?: FinanceTransaction;
  } | null>(null);
  const [accModal, setAccModal] = useState<{ kind: string; editing?: FinanceAccount } | null>(null);
  const [payModal, setPayModal] = useState<CardInvoiceSummary | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<FinanceTransaction | null>(null);
  const [budgetModal, setBudgetModal] = useState(false);

  const p = snapshot.appearance.themeMode === 'dark' ? classicDarkPalette : classicLightPalette;
  const detailAccount = detailAccountId
    ? snapshot.accounts.find((a) => a.id === detailAccountId) ?? null
    : null;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'F2') {
        e.preventDefault();
        setTxModal({ type: 'expense' });
      } else if (e.key === 'F3') {
        e.preventDefault();
        setTxModal({ type: 'transfer' });
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setDetailAccountId(null);
        setActiveTab('consultas');
      } else if (e.altKey && e.key >= '1' && e.key <= '8') {
        const target = CLASSIC_TABS[Number(e.key) - 1];
        if (target) {
          setDetailAccountId(null);
          setActiveTab(target[0]);
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const requestDeleteTx = (tx: FinanceTransaction) => {
    if (tx.seriesId || tx.installmentCount > 1) {
      setDeleteTarget(tx);
    } else {
      void deleteTransaction(tx, 'onlyThis');
    }
  };

  const handleSelectTab = (id: ClassicTabId) => {
    setDetailAccountId(null);
    setActiveTab(id);
  };

  return (
    <div style={{ height: '100vh', display: 'flex', flexDirection: 'column', background: p.canvas, color: p.ink, fontFamily: 'Inter, system-ui, sans-serif' }}>
      <ClassicMenuBar
        p={p}
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        onToggleTheme={() => void store.updateAppearance({ themeMode: p.dark ? 'light' : 'dark' })}
      />

      {detailAccount ? (
        <ClassicAccountDetailView
          p={p}
          account={detailAccount}
          onBack={() => setDetailAccountId(null)}
          onEditAccount={(acc) => setAccModal({ kind: acc.kind, editing: acc })}
          onDeleteAccount={(id) => {
            void deleteAccount(id);
            setDetailAccountId(null);
          }}
          onNewTxForAccount={(acc) => setTxModal({ type: 'expense', accountId: acc.id })}
          onEditTx={(tx) => setTxModal({ editing: tx })}
          onDeleteTx={requestDeleteTx}
          onPayCard={(summary) => setPayModal(summary)}
        />
      ) : (
        <>
          {activeTab === 'ledger' && (
            <ClassicRazaoTab
              p={p}
              onNewTx={() => setTxModal({ type: 'expense' })}
              onTransfer={() => setTxModal({ type: 'transfer' })}
              onNewAccount={() => setAccModal({ kind: 'account' })}
              onOpenCommand={() => handleSelectTab('consultas')}
              onOpenAccount={(acc) => setDetailAccountId(acc.id)}
              onEditTx={(tx) => setTxModal({ editing: tx })}
              onDeleteTx={requestDeleteTx}
            />
          )}
          {activeTab === 'accounts' && (
            <ClassicAccountsTab
              p={p}
              onNewAccount={() => setAccModal({ kind: 'account' })}
              onTransfer={() => setTxModal({ type: 'transfer' })}
              onOpenAccount={(acc) => setDetailAccountId(acc.id)}
              onEditAccount={(acc) => setAccModal({ kind: acc.kind, editing: acc })}
            />
          )}
          {activeTab === 'cards' && (
            <ClassicCardsTab
              p={p}
              onNewCard={() => setAccModal({ kind: 'card' })}
              onOpenAccount={(card) => setDetailAccountId(card.id)}
              onEditCard={(card) => setAccModal({ kind: 'card', editing: card })}
              onPayCard={(summary) => setPayModal(summary)}
            />
          )}
          {activeTab === 'fixed' && (
            <ClassicFixedTab
              p={p}
              onNewTx={() => setTxModal({ type: 'expense' })}
              onEditTx={(tx) => setTxModal({ editing: tx })}
              onDeleteTx={requestDeleteTx}
            />
          )}
          {activeTab === 'budgets' && <ClassicBudgetsTab p={p} onNewBudget={() => setBudgetModal(true)} />}
          {activeTab === 'analytics' && <ClassicAnalyticsTab p={p} />}
          {activeTab === 'consultas' && <ClassicConsultasTab p={p} />}
          {activeTab === 'settings' && <ClassicSettingsTab p={p} />}
        </>
      )}

      <ClassicStatusBar p={p} />

      {txModal && (
        <ClassicTransactionModal
          p={p}
          accounts={snapshot.accounts}
          editing={txModal.editing}
          initialType={txModal.type}
          initialAccountId={txModal.accountId}
          onClose={() => setTxModal(null)}
          onCreate={async (d) => { await createTransaction(d); }}
          onUpdate={async (target, patch, scope) => { await updateTransaction(target, patch, scope); }}
        />
      )}
      {accModal && (
        <ClassicAccountModal
          p={p}
          editing={accModal.editing}
          initialKind={accModal.kind}
          onClose={() => setAccModal(null)}
          onSubmit={async (d) => { await saveAccount(d); }}
        />
      )}
      {payModal && (
        <ClassicInvoicePaymentModal
          p={p}
          summary={payModal}
          cashAccounts={cashAccounts}
          onClose={() => setPayModal(null)}
          onSubmit={async (d) => {
            const dueDay = String(payModal.card.dueDay).padStart(2, '0');
            await payInvoice({
              cardId: payModal.card.id,
              sourceAccountId: d.sourceAccountId,
              amountCents: d.amountCents,
              paymentDate: d.paymentDate,
              invoiceDueDate: `${month}-${dueDay}`,
              notes: d.notes,
              negativeBalanceConfirmed: d.negativeConfirmed,
            });
          }}
        />
      )}
      {budgetModal && (
        <ClassicBudgetModal
          p={p}
          onClose={() => setBudgetModal(false)}
          onSubmit={async (cat, cents) => { await saveBudget({ category: cat, limitCents: cents }); }}
        />
      )}
      {deleteTarget && (
        <ClassicScopeModal
          p={p}
          isInstallment={deleteTarget.installmentCount > 1}
          onClose={() => setDeleteTarget(null)}
          onSelect={(scope) => {
            void deleteTransaction(deleteTarget, scope);
            setDeleteTarget(null);
          }}
        />
      )}
    </div>
  );
}
