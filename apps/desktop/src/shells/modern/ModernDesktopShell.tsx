import { useState } from 'react';
import type {
  CardInvoiceSummary,
  FinanceAccount,
  FinanceTransaction,
  TransactionType,
} from '@saldo/core';
import { modernDarkPalette, modernLightPalette } from '@saldo/design-tokens';
import {
  useBudgets,
  useCashAccounts,
  useCreditCards,
  useLedgerRegister,
  useSaldo,
} from '@saldo/shared-hooks';
import { ModernAccountDetailView } from './features/ModernAccountDetailView';
import { ModernAccountsTab } from './features/ModernAccountsTab';
import { ModernAnalyticsTab } from './features/ModernAnalyticsTab';
import { ModernAssistantTab } from './features/ModernAssistantTab';
import { ModernCardsTab } from './features/ModernCardsTab';
import { ModernDashboardTab } from './features/ModernDashboardTab';
import { ModernExtratoTab } from './features/ModernExtratoTab';
import { ModernBudgetsTab } from './features/ModernBudgetsTab';
import { ModernFixedTab } from './features/ModernFixedTab';
import { ModernSettingsTab } from './features/ModernSettingsTab';
import { ModernSidebar, type ModernNavId } from './layout/ModernSidebar';
import { ModernAccountModal } from './modals/ModernAccountModal';
import { ModernBudgetModal } from './modals/ModernBudgetModal';
import { ModernInvoicePaymentModal } from './modals/ModernInvoicePaymentModal';
import { ModernScopeModal } from './modals/ModernScopeModal';
import { ModernTransactionModal } from './modals/ModernTransactionModal';

/**
 * Thin Modern Desktop Shell aggregator (Electron + React).
 * Composes Sidebar, active tab or individual Account/Card detail view,
 * and isolated modal dialogs from `./modals/*`.
 */
export function ModernDesktopShell() {
  const { snapshot, month } = useSaldo();
  const { cashAccounts, saveAccount, deleteAccount } = useCashAccounts();
  const { payInvoice } = useCreditCards();
  const { createTransaction, updateTransaction, deleteTransaction } = useLedgerRegister();
  const { saveBudget } = useBudgets();

  const [active, setActive] = useState<ModernNavId>('home');
  const [detailAccountId, setDetailAccountId] = useState<string | null>(null);
  const [extratoMode, setExtratoMode] = useState<'list' | 'agenda'>('list');
  const [txModal, setTxModal] = useState<{
    type?: TransactionType;
    date?: string;
    accountId?: string;
    editing?: FinanceTransaction;
  } | null>(null);
  const [accModal, setAccModal] = useState<{ kind: string; editing?: FinanceAccount } | null>(null);
  const [payModal, setPayModal] = useState<CardInvoiceSummary | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<FinanceTransaction | null>(null);
  const [budgetModal, setBudgetModal] = useState(false);

  const p = snapshot.appearance.themeMode === 'dark' ? modernDarkPalette : modernLightPalette;
  const detailAccount = detailAccountId
    ? snapshot.accounts.find((a) => a.id === detailAccountId) ?? null
    : null;

  const requestDeleteTx = (tx: FinanceTransaction) => {
    if (tx.seriesId || tx.installmentCount > 1) {
      setDeleteTarget(tx);
    } else {
      void deleteTransaction(tx, 'onlyThis');
    }
  };

  const handleSelectNav = (id: ModernNavId) => {
    setDetailAccountId(null);
    setActive(id);
  };

  return (
    <div style={{ height: '100vh', display: 'flex', background: p.bg, color: p.ink, fontFamily: 'Inter, system-ui, sans-serif' }}>
      <ModernSidebar
        p={p}
        active={active}
        onSelect={handleSelectNav}
        onSelectAccount={(acc) => setDetailAccountId(acc.id)}
      />

      <main style={{ flex: 1, overflow: 'auto', padding: '26px 32px' }}>
        {detailAccount ? (
          <ModernAccountDetailView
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
            onPayInvoice={(summary) => setPayModal(summary)}
          />
        ) : (
          <>
            {active === 'home' && (
              <ModernDashboardTab
                p={p}
                onNewExpense={() => setTxModal({ type: 'expense' })}
                onNewIncome={() => setTxModal({ type: 'income' })}
                onTransfer={() => setTxModal({ type: 'transfer' })}
                onOpenAI={() => handleSelectNav('assistant')}
                onOpenExtrato={() => handleSelectNav('extrato')}
                onOpenFixed={() => handleSelectNav('fixed')}
                onSelectAccount={(acc) => setDetailAccountId(acc.id)}
              />
            )}
            {active === 'extrato' && (
              <ModernExtratoTab
                p={p}
                viewMode={extratoMode}
                onViewModeChange={setExtratoMode}
                onNewTxAtDate={(date) => setTxModal({ type: 'expense', date })}
                onEditTx={(tx) => setTxModal({ editing: tx })}
                onDeleteTx={requestDeleteTx}
              />
            )}
            {active === 'accounts' && (
              <ModernAccountsTab
                p={p}
                onNewAccount={() => setAccModal({ kind: 'account' })}
                onEditAccount={(editing) => setAccModal({ kind: editing.kind, editing })}
                onOpenAccount={(acc) => setDetailAccountId(acc.id)}
                onTransfer={() => setTxModal({ type: 'transfer' })}
              />
            )}
            {active === 'cards' && (
              <ModernCardsTab
                p={p}
                onNewCard={() => setAccModal({ kind: 'card' })}
                onEditCard={(editing) => setAccModal({ kind: 'card', editing })}
                onOpenCard={(card) => setDetailAccountId(card.id)}
                onPayInvoice={(summary) => setPayModal(summary)}
              />
            )}
            {active === 'fixed' && (
              <ModernFixedTab
                p={p}
                onNewFixed={() => setTxModal({ type: 'expense' })}
                onEditTx={(tx) => setTxModal({ editing: tx })}
                onDeleteTx={requestDeleteTx}
              />
            )}
            {active === 'budgets' && <ModernBudgetsTab p={p} onNewBudget={() => setBudgetModal(true)} />}
            {active === 'analytics' && <ModernAnalyticsTab p={p} />}
            {active === 'assistant' && <ModernAssistantTab p={p} />}
            {active === 'settings' && <ModernSettingsTab p={p} />}
          </>
        )}
      </main>

      {txModal && (
        <ModernTransactionModal
          p={p}
          accounts={snapshot.accounts}
          editing={txModal.editing}
          initialType={txModal.type}
          initialAccountId={txModal.accountId}
          initialDate={txModal.date}
          onClose={() => setTxModal(null)}
          onCreate={async (d) => { await createTransaction(d); }}
          onUpdate={async (target, patch, scope) => { await updateTransaction(target, patch, scope); }}
        />
      )}
      {accModal && (
        <ModernAccountModal
          p={p}
          editing={accModal.editing}
          initialKind={accModal.kind}
          onClose={() => setAccModal(null)}
          onSubmit={async (d) => { await saveAccount(d); }}
        />
      )}
      {payModal && (
        <ModernInvoicePaymentModal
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
              negativeBalanceConfirmed: d.negativeConfirmed,
            });
          }}
        />
      )}
      {budgetModal && (
        <ModernBudgetModal
          p={p}
          onClose={() => setBudgetModal(false)}
          onSubmit={async (cat, cents) => { await saveBudget({ category: cat, limitCents: cents }); }}
        />
      )}
      {deleteTarget && (
        <ModernScopeModal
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
