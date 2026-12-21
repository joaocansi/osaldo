import type { ClassicPalette } from '@saldo/design-tokens';
import { LedgerButton } from '../ui/LedgerButton';

export const CLASSIC_TABS = [
  ['ledger', 'Razão'],
  ['accounts', 'Contas'],
  ['cards', 'Cartões'],
  ['fixed', 'Fixos & Agenda'],
  ['budgets', 'Orçamento'],
  ['analytics', 'Análises'],
  ['consultas', 'Consultas'],
  ['settings', 'Configurações'],
] as const;

export type ClassicTabId = (typeof CLASSIC_TABS)[number][0];

/** 36px desktop top menu bar for Ledger Classic. */
export function ClassicMenuBar({
  p,
  activeTab,
  onSelectTab,
  onToggleTheme,
}: {
  p: ClassicPalette;
  activeTab: ClassicTabId;
  onSelectTab: (id: ClassicTabId) => void;
  onToggleTheme: () => void;
}) {
  return (
    <header
      style={{
        height: 36,
        padding: '0 12px',
        background: p.chrome,
        borderBottom: `1px solid ${p.border}`,
        display: 'flex',
        alignItems: 'center',
        gap: 4,
      }}
    >
      <span style={{ fontWeight: 800, fontSize: 14, marginRight: 10 }}>Saldo</span>
      <nav style={{ display: 'flex', alignItems: 'center', flex: 1, overflowX: 'auto' }}>
        {CLASSIC_TABS.map(([id, label]) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelectTab(id)}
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
      <LedgerButton p={p} label={p.dark ? '☀ Claro' : '☾ Escuro'} onClick={onToggleTheme} />
    </header>
  );
}
