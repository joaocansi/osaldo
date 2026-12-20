import { useState } from 'react';
import { modernDarkPalette, modernLightPalette } from '@saldo/design-tokens';
import { useBudgets, useCashAccounts, useLedgerRegister, useSaldo } from '@saldo/shared-hooks';
import {
  ModernAccountModal,
  ModernBudgetModal,
  ModernTransactionModal,
} from './components/ModernModals';
import { ModernDashboardTab } from './features/ModernDashboardTab';
import {
  ModernAccountsTab,
  ModernCardsTab,
  ModernExtratoTab,
  ModernPlanningAndSettingsTab,
} from './features/ModernViews';

const NAV_ITEMS = [
  ['home', 'Início'],
  ['extrato', 'Extrato'],
  ['accounts', 'Contas'],
  ['cards', 'Cartões'],
  ['fixed', 'Fixos'],
  ['budgets', 'Orçamentos'],
  ['analytics', 'Análises'],
  ['assistant', 'Assistente'],
  ['settings', 'Configurações'],
] as const;

type ModernTabId = (typeof NAV_ITEMS)[number][0];

/** Isolated Modern Desktop Shell (Electron + React). */
export function ModernDesktopShell() {
  const { snapshot } = useSaldo();
  const { saveAccount } = useCashAccounts();
  const { createTransaction } = useLedgerRegister();
  const { saveBudget } = useBudgets();

  const [active, setActive] = useState<ModernTabId>('home');
  const [txModal, setTxModal] = useState<{ type: 'expense' | 'transfer'; date?: string } | null>(null);
  const [accModal, setAccModal] = useState<'account' | 'card' | null>(null);
  const [budgetModal, setBudgetModal] = useState(false);

  const dark = snapshot.appearance.themeMode === 'dark';
  const p = dark ? modernDarkPalette : modernLightPalette;

  return (
    <div style={{ height: '100vh', display: 'flex', background: p.bg, color: p.ink, fontFamily: 'Inter, system-ui, sans-serif' }}>
      <aside style={{ width: 232, background: p.surface, borderRight: `1px solid ${p.border}`, padding: '22px 14px', display: 'flex', flexDirection: 'column', gap: 4 }}>
        <div style={{ fontSize: 18, fontWeight: 800, padding: '0 10px 14px', color: p.ink }}>Saldo</div>
        {NAV_ITEMS.map(([id, label]) => {
          const isAct = active === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setActive(id)}
              style={{
                height: 38,
                padding: '0 12px',
                borderRadius: 10,
                border: 'none',
                background: isAct ? p.primary : 'transparent',
                color: isAct ? p.onPrimary : p.muted,
                fontSize: 13.5,
                fontWeight: isAct ? 600 : 500,
                textAlign: 'left',
                cursor: 'pointer',
              }}
            >
              {label}
            </button>
          );
        })}
      </aside>

      <main style={{ flex: 1, overflow: 'auto', padding: 28 }}>
        {active === 'home' && (
          <ModernDashboardTab p={p} onRegister={() => setTxModal({ type: 'expense' })} onOpenExtrato={() => setActive('extrato')} />
        )}
        {active === 'accounts' && (
          <ModernAccountsTab p={p} onNewAccount={() => setAccModal('account')} onTransfer={() => setTxModal({ type: 'transfer' })} />
        )}
        {active === 'cards' && <ModernCardsTab p={p} onNewCard={() => setAccModal('card')} />}
        {active === 'extrato' && (
          <ModernExtratoTab p={p} onNewTxAtDate={(date) => setTxModal({ type: 'expense', date })} />
        )}
        {(active === 'fixed' || active === 'budgets' || active === 'analytics' || active === 'assistant' || active === 'settings') && (
          <ModernPlanningAndSettingsTab p={p} tab={active} onNewBudget={() => setBudgetModal(true)} />
        )}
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
          initialKind={accModal}
          onClose={() => setAccModal(null)}
          onSubmit={async (d) => { await saveAccount(d); }}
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
