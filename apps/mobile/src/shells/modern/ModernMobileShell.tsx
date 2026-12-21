import { useState } from 'react';
import { SafeAreaView, StyleSheet } from 'react-native';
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
import { ModernAccountDetailScreen } from './features/ModernAccountDetailScreen';
import { ModernAccountsAndCardsScreen } from './features/ModernAccountsAndCardsScreen';
import { ModernExtratoScreen } from './features/ModernExtratoScreen';
import { ModernHomeScreen } from './features/ModernHomeScreen';
import { ModernMoreScreen, type ModernMoreSection } from './features/ModernMoreScreen';
import { ModernBottomBar, type ModernMobileTabId } from './layout/ModernBottomBar';
import { ModernAccountModal } from './modals/ModernAccountModal';
import { ModernBudgetModal } from './modals/ModernBudgetModal';
import { ModernInvoicePaymentModal } from './modals/ModernInvoicePaymentModal';
import { ModernQuickActionSheet } from './modals/ModernQuickActionSheet';
import { ModernScopeModal } from './modals/ModernScopeModal';
import { ModernTransactionModal } from './modals/ModernTransactionModal';

/**
 * Thin Modern Mobile Shell aggregator (React Native).
 * Composes active feature screen or individual Account/Card detail screen,
 * Option 1 Hold-to-Talk bottom bar, and isolated modal sheets from `./modals/*`.
 */
export function ModernMobileShell() {
  const { snapshot, month } = useSaldo();
  const { cashAccounts, saveAccount, deleteAccount } = useCashAccounts();
  const { payInvoice } = useCreditCards();
  const { createTransaction, updateTransaction, deleteTransaction } = useLedgerRegister();
  const { saveBudget } = useBudgets();

  const [tab, setTab] = useState<ModernMobileTabId>('home');
  const [moreSection, setMoreSection] = useState<ModernMoreSection>('fixed');
  const [extratoMode, setExtratoMode] = useState<'list' | 'agenda'>('list');
  const [detailAccountId, setDetailAccountId] = useState<string | null>(null);
  const [quickOpen, setQuickOpen] = useState(false);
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

  const openMore = (sec: ModernMoreSection) => {
    setDetailAccountId(null);
    setMoreSection(sec);
    setTab('more');
  };

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: p.bg }]}>
      {detailAccount ? (
        <ModernAccountDetailScreen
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
          {tab === 'home' ? (
            <ModernHomeScreen
              p={p}
              onSelectAccount={(acc) => setDetailAccountId(acc.id)}
              onEditTx={(tx) => setTxModal({ editing: tx })}
              onOpenExtrato={() => setTab('extrato')}
            />
          ) : null}
          {tab === 'extrato' ? (
            <ModernExtratoScreen
              p={p}
              viewMode={extratoMode}
              onViewModeChange={setExtratoMode}
              onNewTxAtDate={(date) => setTxModal({ type: 'expense', date })}
              onEditTx={(tx) => setTxModal({ editing: tx })}
              onDeleteTx={requestDeleteTx}
            />
          ) : null}
          {tab === 'accounts' ? (
            <ModernAccountsAndCardsScreen
              p={p}
              onNewAccount={() => setAccModal({ kind: 'account' })}
              onNewCard={() => setAccModal({ kind: 'card' })}
              onTransfer={() => setTxModal({ type: 'transfer' })}
              onOpenAccount={(acc) => setDetailAccountId(acc.id)}
              onPayInvoice={(summary) => setPayModal(summary)}
            />
          ) : null}
          {tab === 'more' ? (
            <ModernMoreScreen
              key={moreSection}
              p={p}
              initialSection={moreSection}
              onNewFixed={() => setTxModal({ type: 'expense' })}
              onNewBudget={() => setBudgetModal(true)}
              onEditTx={(tx) => setTxModal({ editing: tx })}
              onDeleteTx={requestDeleteTx}
            />
          ) : null}
        </>
      )}

      <ModernBottomBar
        p={p}
        active={tab}
        voiceEnabled={snapshot.ai.voiceEnabled}
        onSelect={(next) => {
          setDetailAccountId(null);
          setTab(next);
        }}
        onTapQuickAction={() => setQuickOpen(true)}
        onVoiceProcessed={() => openMore('assistant')}
      />

      {quickOpen ? (
        <ModernQuickActionSheet
          p={p}
          onClose={() => setQuickOpen(false)}
          onNewExpense={() => setTxModal({ type: 'expense' })}
          onNewIncome={() => setTxModal({ type: 'income' })}
          onTransfer={() => setTxModal({ type: 'transfer' })}
          onNewAccount={() => setAccModal({ kind: 'account' })}
          onNewCard={() => setAccModal({ kind: 'card' })}
          onOpenAssistant={() => openMore('assistant')}
        />
      ) : null}

      {txModal ? (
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
      ) : null}

      {accModal ? (
        <ModernAccountModal
          p={p}
          editing={accModal.editing}
          initialKind={accModal.kind}
          onClose={() => setAccModal(null)}
          onSubmit={async (d) => { await saveAccount(d); }}
        />
      ) : null}

      {payModal ? (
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
      ) : null}

      {budgetModal ? (
        <ModernBudgetModal
          p={p}
          onClose={() => setBudgetModal(false)}
          onSubmit={async (cat, cents) => { await saveBudget({ category: cat, limitCents: cents }); }}
        />
      ) : null}

      {deleteTarget ? (
        <ModernScopeModal
          p={p}
          isInstallment={deleteTarget.installmentCount > 1}
          onClose={() => setDeleteTarget(null)}
          onSelect={(scope) => {
            void deleteTransaction(deleteTarget, scope);
            setDeleteTarget(null);
          }}
        />
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
});
