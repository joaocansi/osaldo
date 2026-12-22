import { useEffect, useState } from 'react';
import { BackHandler, Platform, StyleSheet, View } from 'react-native';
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
import { ModernMobileHeader } from './layout/ModernMobileHeader';
import { ModernAccountModal } from './modals/ModernAccountModal';
import { ModernBudgetModal } from './modals/ModernBudgetModal';
import { ModernInvoicePaymentModal } from './modals/ModernInvoicePaymentModal';
import { ModernQuickActionSheet } from './modals/ModernQuickActionSheet';
import { ModernScopeModal } from './modals/ModernScopeModal';
import { ModernTransactionModal } from './modals/ModernTransactionModal';

/**
 * Edge-to-edge Modern Mobile Shell aggregator (React Native) with
 * Android hardware Back button handling, SafeArea insets via header/footer, and isolated modals.
 */
export function ModernMobileShell() {
  const { snapshot, store, month, setMonth } = useSaldo();
  const { cashAccounts, saveAccount, deleteAccount } = useCashAccounts();
  const { payInvoice } = useCreditCards();
  const { createTransaction, updateTransaction, deleteTransaction } = useLedgerRegister();
  const { saveBudget } = useBudgets();

  const [tab, setTab] = useState<ModernMobileTabId>('home');
  const [moreSection, setMoreSection] = useState<ModernMoreSection>('hub');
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

  // Handle Android system Back button / edge swipe-back gesture naturally.
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (quickOpen) { setQuickOpen(false); return true; }
      if (txModal) { setTxModal(null); return true; }
      if (accModal) { setAccModal(null); return true; }
      if (payModal) { setPayModal(null); return true; }
      if (deleteTarget) { setDeleteTarget(null); return true; }
      if (budgetModal) { setBudgetModal(false); return true; }
      if (detailAccountId) { setDetailAccountId(null); return true; }
      if (tab === 'more' && moreSection !== 'hub') { setMoreSection('hub'); return true; }
      if (tab !== 'home') { setTab('home'); return true; }
      return false;
    });
    return () => sub.remove();
  }, [quickOpen, txModal, accModal, payModal, deleteTarget, budgetModal, detailAccountId, tab, moreSection]);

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
    <View style={[styles.root, { backgroundColor: p.bg }]}>
      <ModernMobileHeader
        p={p}
        month={month}
        settingsActive={tab === 'more' && moreSection === 'settings'}
        assistantActive={tab === 'more' && moreSection === 'assistant'}
        onChangeMonth={setMonth}
        onToggleTheme={() =>
          void store.updateAppearance({ themeMode: p.dark ? 'light' : 'dark' })
        }
        onOpenAssistant={() => openMore('assistant')}
        onOpenSettings={() => openMore('settings')}
      />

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
              onOpenFixed={() => openMore('fixed')}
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
              p={p}
              initialSection={moreSection}
              onSectionChange={setMoreSection}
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
          if (next === 'more') setMoreSection('hub');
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
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
});
