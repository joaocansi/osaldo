import { useEffect, useState } from 'react';
import { BackHandler, Platform, StyleSheet, View } from 'react-native';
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
import { ClassicAccountDetailScreen } from './features/ClassicAccountDetailScreen';
import { ClassicAccountsScreen } from './features/ClassicAccountsScreen';
import { ClassicCardsScreen } from './features/ClassicCardsScreen';
import { ClassicMoreScreen, type ClassicMoreSection } from './features/ClassicMoreScreen';
import { ClassicRazaoScreen } from './features/ClassicRazaoScreen';
import { ClassicBottomTabs, type ClassicMobileTabId } from './layout/ClassicBottomTabs';
import { ClassicMobileHeader } from './layout/ClassicMobileHeader';
import { ClassicAccountModal } from './modals/ClassicAccountModal';
import { ClassicBudgetModal } from './modals/ClassicBudgetModal';
import { ClassicInvoicePaymentModal } from './modals/ClassicInvoicePaymentModal';
import { ClassicScopeModal } from './modals/ClassicScopeModal';
import { ClassicTransactionModal } from './modals/ClassicTransactionModal';

/**
 * Edge-to-edge Ledger Classic Mobile Shell aggregator (React Native) with
 * Android hardware Back button handling, SafeArea insets via header/footer, and isolated modals.
 */
export function ClassicMobileShell() {
  const { snapshot, store, month, setMonth } = useSaldo();
  const { cashAccounts, saveAccount, deleteAccount } = useCashAccounts();
  const { payInvoice } = useCreditCards();
  const { createTransaction, updateTransaction, deleteTransaction } = useLedgerRegister();
  const { saveBudget } = useBudgets();

  const [tab, setTab] = useState<ClassicMobileTabId>('ledger');
  const [moreSection, setMoreSection] = useState<ClassicMoreSection>('hub');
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

  // Handle Android system Back button / predictive back gesture naturally.
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (txModal) { setTxModal(null); return true; }
      if (accModal) { setAccModal(null); return true; }
      if (payModal) { setPayModal(null); return true; }
      if (deleteTarget) { setDeleteTarget(null); return true; }
      if (budgetModal) { setBudgetModal(false); return true; }
      if (detailAccountId) { setDetailAccountId(null); return true; }
      if (tab === 'more' && moreSection !== 'hub') { setMoreSection('hub'); return true; }
      if (tab !== 'ledger') { setTab('ledger'); return true; }
      return false;
    });
    return () => sub.remove();
  }, [txModal, accModal, payModal, deleteTarget, budgetModal, detailAccountId, tab, moreSection]);

  const requestDeleteTx = (tx: FinanceTransaction) => {
    if (tx.seriesId || tx.installmentCount > 1) {
      setDeleteTarget(tx);
    } else {
      void deleteTransaction(tx, 'onlyThis');
    }
  };

  const openMoreSection = (sec: ClassicMoreSection) => {
    setDetailAccountId(null);
    setMoreSection(sec);
    setTab('more');
  };

  return (
    <View style={[styles.root, { backgroundColor: p.canvas }]}>
      <ClassicMobileHeader
        p={p}
        month={month}
        settingsActive={tab === 'more' && moreSection === 'settings'}
        onChangeMonth={setMonth}
        onToggleTheme={() =>
          void store.updateAppearance({ themeMode: p.dark ? 'light' : 'dark' })
        }
        onOpenSettings={() => openMoreSection('settings')}
      />

      {detailAccount ? (
        <ClassicAccountDetailScreen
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
          {tab === 'ledger' ? (
            <ClassicRazaoScreen
              p={p}
              onNewTx={() => setTxModal({ type: 'expense' })}
              onTransfer={() => setTxModal({ type: 'transfer' })}
              onOpenConsultas={() => openMoreSection('consultas')}
              onEditTx={(tx) => setTxModal({ editing: tx })}
              onDeleteTx={requestDeleteTx}
            />
          ) : null}
          {tab === 'accounts' ? (
            <ClassicAccountsScreen
              p={p}
              onNewAccount={() => setAccModal({ kind: 'account' })}
              onTransfer={() => setTxModal({ type: 'transfer' })}
              onOpenAccount={(acc) => setDetailAccountId(acc.id)}
            />
          ) : null}
          {tab === 'cards' ? (
            <ClassicCardsScreen
              p={p}
              onNewCard={() => setAccModal({ kind: 'card' })}
              onOpenCard={(card) => setDetailAccountId(card.id)}
              onPayCard={(summary) => setPayModal(summary)}
            />
          ) : null}
          {tab === 'more' ? (
            <ClassicMoreScreen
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

      <ClassicBottomTabs
        p={p}
        active={tab}
        onSelect={(next) => {
          setDetailAccountId(null);
          if (next === 'more') setMoreSection('hub');
          setTab(next);
        }}
        onNewTx={() => setTxModal({ type: 'expense' })}
      />

      {txModal ? (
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
      ) : null}

      {accModal ? (
        <ClassicAccountModal
          p={p}
          editing={accModal.editing}
          initialKind={accModal.kind}
          onClose={() => setAccModal(null)}
          onSubmit={async (d) => { await saveAccount(d); }}
        />
      ) : null}

      {payModal ? (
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
              negativeBalanceConfirmed: d.negativeConfirmed,
            });
          }}
        />
      ) : null}

      {budgetModal ? (
        <ClassicBudgetModal
          p={p}
          onClose={() => setBudgetModal(false)}
          onSubmit={async (cat, cents) => { await saveBudget({ category: cat, limitCents: cents }); }}
        />
      ) : null}

      {deleteTarget ? (
        <ClassicScopeModal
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
