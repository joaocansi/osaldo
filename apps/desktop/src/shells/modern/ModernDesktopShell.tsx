import { useState } from 'react';
import type { CardInvoiceSummary, FinanceAccount } from '@saldo/core';
import { modernDarkPalette, modernLightPalette } from '@saldo/design-tokens';
import {
  useBudgets,
  useCashAccounts,
  useCreditCards,
  useLedgerRegister,
  useSaldo,
} from '@saldo/shared-hooks';
import {
  ModernAccountModal,
  ModernBudgetModal,
  ModernInvoicePaymentModal,
  ModernTransactionModal,
} from './components/ModernModals';
import { ModernAccountsTab } from './features/ModernAccountsTab';
import { ModernAnalyticsTab } from './features/ModernAnalyticsTab';
import { ModernAssistantTab } from './features/ModernAssistantTab';
import { ModernCardsTab } from './features/ModernCardsTab';
import { ModernDashboardTab } from './features/ModernDashboardTab';
import { ModernExtratoTab } from './features/ModernExtratoTab';
import { ModernBudgetsTab, ModernFixedTab } from './features/ModernFixedAndBudgets';
import { ModernSettingsTab } from './features/ModernSettingsTab';
import { ModernSidebar, type ModernNavId } from './layout/ModernSidebar';

/**
 * Isolated Modern Desktop Shell (Electron + React) replicating the complete
 * Flutter Modern feature set, Matte Obsidian palette, SaldoMark SVG, icons,
 * bank card themes, charts, persistent Agenda mode, and modals.
 */
export function ModernDesktopShell() {
  const { snapshot, month } = useSaldo();
  const { cashAccounts, saveAccount } = useCashAccounts();
  const { payInvoice } = useCreditCards();
  const { createTransaction } = useLedgerRegister();
  const { saveBudget } = useBudgets();

  const [active, setActive] = useState<ModernNavId>('home');
  const [extratoMode, setExtratoMode] = useState<'list' | 'agenda'>('list');
  const [txModal, setTxModal] = useState<{ type: 'expense' | 'income' | 'transfer'; date?: string } | null>(null);
  const [accModal, setAccModal] = useState<{ kind: 'account' | 'card'; editing?: FinanceAccount } | null>(null);
  const [payModal, setPayModal] = useState<CardInvoiceSummary | null>(null);
  const [budgetModal, setBudgetModal] = useState(false);

  const p = snapshot.appearance.themeMode === 'dark' ? modernDarkPalette : modernLightPalette;

  return (
    <div style={{ height: '100vh', display: 'flex', background: p.bg, color: p.ink, fontFamily: 'Inter, system-ui, sans-serif' }}>
      <ModernSidebar p={p} active={active} onSelect={setActive} />

      <main style={{ flex: 1, overflow: 'auto', padding: '26px 32px' }}>
        {active === 'home' && (
          <ModernDashboardTab
            p={p}
            onNewExpense={() => setTxModal({ type: 'expense' })}
            onNewIncome={() => setTxModal({ type: 'income' })}
            onTransfer={() => setTxModal({ type: 'transfer' })}
            onOpenAI={() => setActive('assistant')}
            onOpenExtrato={() => setActive('extrato')}
            onOpenFixed={() => setActive('fixed')}
            onSelectAccount={(acc) => setActive(acc.kind === 'card' ? 'cards' : 'accounts')}
          />
        )}
        {active === 'extrato' && (
          <ModernExtratoTab
            p={p}
            viewMode={extratoMode}
            onViewModeChange={setExtratoMode}
            onNewTxAtDate={(date) => setTxModal({ type: 'expense', date })}
          />
        )}
        {active === 'accounts' && (
          <ModernAccountsTab
            p={p}
            onNewAccount={() => setAccModal({ kind: 'account' })}
            onEditAccount={(editing) => setAccModal({ kind: 'account', editing })}
            onTransfer={() => setTxModal({ type: 'transfer' })}
          />
        )}
        {active === 'cards' && (
          <ModernCardsTab
            p={p}
            onNewCard={() => setAccModal({ kind: 'card' })}
            onEditCard={(editing) => setAccModal({ kind: 'card', editing })}
            onPayInvoice={(summary) => setPayModal(summary)}
          />
        )}
        {active === 'fixed' && <ModernFixedTab p={p} onNewFixed={() => setTxModal({ type: 'expense' })} />}
        {active === 'budgets' && <ModernBudgetsTab p={p} onNewBudget={() => setBudgetModal(true)} />}
        {active === 'analytics' && <ModernAnalyticsTab p={p} />}
        {active === 'assistant' && <ModernAssistantTab p={p} />}
        {active === 'settings' && <ModernSettingsTab p={p} />}
      </main>

      {txModal && (
        <ModernTransactionModal
          p={p}
          accounts={snapshot.accounts}
          initialType={txModal.type}
          initialDate={txModal.date}
          onClose={() => setTxModal(null)}
          onSubmit={async (d) => { await createTransaction(d); }}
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
    </div>
  );
}
