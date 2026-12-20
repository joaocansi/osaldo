import { useEffect, useState } from 'react';
import {
  classicDarkPalette,
  classicLightPalette,
} from '@saldo/design-tokens';
import {
  useBudgets,
  useCashAccounts,
  useLedgerRegister,
  useSaldo,
} from '@saldo/shared-hooks';
import {
  ClassicAccountModal,
  ClassicBudgetModal,
  ClassicTransactionModal,
} from './components/ClassicModals';
import { ClassicRazaoTab } from './features/ClassicRazaoTab';
import {
  ClassicAccountsTab,
  ClassicAnalyticsTab,
  ClassicBudgetsTab,
  ClassicCardsTab,
  ClassicConsultasTab,
  ClassicFixedTab,
  ClassicSettingsTab,
} from './features/ClassicSecondaryTabs';
import { LedgerButton } from './ui/ClassicPrimitives';

const TABS = [
  ['ledger', 'Razão'],
  ['accounts', 'Contas'],
  ['cards', 'Cartões'],
  ['fixed', 'Fixos & Agenda'],
  ['budgets', 'Orçamento'],
  ['analytics', 'Análises'],
  ['consultas', 'Consultas'],
  ['settings', 'Configurações'],
] as const;

type ClassicTabId = (typeof TABS)[number][0];

/**
 * Isolated Ledger Classic Desktop Shell (Electron + React).
 * Consumes `@saldo/core` strictly via `@saldo/shared-hooks`.
 */
export function ClassicDesktopShell() {
  const { snapshot, store } = useSaldo();
  const { saveAccount } = useCashAccounts();
  const { createTransaction } = useLedgerRegister();
  const { saveBudget } = useBudgets();

  const [activeTab, setActiveTab] = useState<ClassicTabId>('ledger');
  const [txModal, setTxModal] = useState<'expense' | 'transfer' | null>(null);
  const [accModal, setAccModal] = useState<'account' | 'card' | null>(null);
  const [budgetModal, setBudgetModal] = useState(false);

  const p = snapshot.appearance.themeMode === 'dark' ? classicDarkPalette : classicLightPalette;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'F2') {
        e.preventDefault();
        setTxModal('expense');
      } else if (e.key === 'F3') {
        e.preventDefault();
        setTxModal('transfer');
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setActiveTab('consultas');
      } else if (e.altKey && e.key >= '1' && e.key <= '8') {
        const target = TABS[Number(e.key) - 1];
        if (target) setActiveTab(target[0]);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div style={{ height: '100vh', display: 'flex', flexDirection: 'column', background: p.canvas, color: p.ink, fontFamily: 'Inter, system-ui, sans-serif' }}>
      {/* 36px Desktop Menu Bar */}
      <header style={{ height: 36, padding: '0 12px', background: p.chrome, borderBottom: `1px solid ${p.border}`, display: 'flex', alignItems: 'center', gap: 4 }}>
        <span style={{ fontWeight: 800, fontSize: 14, marginRight: 10 }}>Saldo</span>
        <nav style={{ display: 'flex', alignItems: 'center', flex: 1, overflowX: 'auto' }}>
          {TABS.map(([id, label]) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                style={{
                  height: 36,
                  padding: '0 11px',
                  background: active ? p.toolbar : 'transparent',
                  border: 'none',
                  borderBottom: `2.5px solid ${active ? p.accentBg : 'transparent'}`,
                  color: active ? p.ink : p.muted,
                  fontWeight: active ? 700 : 500,
                  fontSize: 12.5,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                }}
              >
                {label}
              </button>
            );
          })}
        </nav>
        <LedgerButton
          p={p}
          label={p.dark ? '☀ Claro' : '☾ Escuro'}
          onClick={() => void store.updateAppearance({ themeMode: p.dark ? 'light' : 'dark' })}
        />
      </header>

      {/* Active Tab */}
      {activeTab === 'ledger' && (
        <ClassicRazaoTab
          p={p}
          onNewTx={() => setTxModal('expense')}
          onTransfer={() => setTxModal('transfer')}
          onNewAccount={() => setAccModal('account')}
          onOpenCommand={() => setActiveTab('consultas')}
        />
      )}
      {activeTab === 'accounts' && (
        <ClassicAccountsTab p={p} onNewAccount={() => setAccModal('account')} onTransfer={() => setTxModal('transfer')} />
      )}
      {activeTab === 'cards' && <ClassicCardsTab p={p} onNewCard={() => setAccModal('card')} />}
      {activeTab === 'fixed' && <ClassicFixedTab p={p} onNewTx={() => setTxModal('expense')} />}
      {activeTab === 'budgets' && <ClassicBudgetsTab p={p} onNewBudget={() => setBudgetModal(true)} />}
      {activeTab === 'analytics' && <ClassicAnalyticsTab p={p} />}
      {activeTab === 'consultas' && <ClassicConsultasTab p={p} />}
      {activeTab === 'settings' && <ClassicSettingsTab p={p} />}

      {/* 26px Status Bar */}
      <footer style={{ height: 26, padding: '0 12px', background: p.chrome, borderTop: `1px solid ${p.border}`, display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 11, color: p.muted }}>
        <span>Local-first · Dados interoperáveis (Classic ↔ Modern)</span>
        <span>Alt+1–8 Abas · F2 Novo · F3 Transferir · Ctrl+K Consultas</span>
      </footer>

      {txModal && (
        <ClassicTransactionModal
          p={p}
          accounts={snapshot.accounts}
          initialType={txModal}
          onClose={() => setTxModal(null)}
          onSubmit={async (d) => { await createTransaction(d); }}
        />
      )}
      {accModal && (
        <ClassicAccountModal
          p={p}
          initialKind={accModal}
          onClose={() => setAccModal(null)}
          onSubmit={async (d) => { await saveAccount(d); }}
        />
      )}
      {budgetModal && (
        <ClassicBudgetModal
          p={p}
          onClose={() => setBudgetModal(false)}
          onSubmit={async (cat, cents) => { await saveBudget({ category: cat, limitCents: cents }); }}
        />
      )}
    </div>
  );
}
