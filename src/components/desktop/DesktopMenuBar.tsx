import { Moon, Sun } from 'lucide-react';
import type { ClassicPalette } from '../../theme/classicTokens';
import { SaldoMark } from '../shared/SaldoMark';

export type DesktopTabId =
  | 'razao'
  | 'accounts'
  | 'cards'
  | 'fixed'
  | 'budgets'
  | 'analytics'
  | 'consultas'
  | 'settings';

export const DESKTOP_TABS: Array<{ id: DesktopTabId; label: string }> = [
  { id: 'razao', label: 'Razão' },
  { id: 'accounts', label: 'Contas' },
  { id: 'cards', label: 'Cartões' },
  { id: 'fixed', label: 'Fixos & Agenda' },
  { id: 'budgets', label: 'Orçamento' },
  { id: 'analytics', label: 'Análises' },
  { id: 'consultas', label: 'Consultas' },
  { id: 'settings', label: 'Configurações' },
];

interface DesktopMenuBarProps {
  activeTab: DesktopTabId;
  onSelectTab: (tab: DesktopTabId) => void;
  onToggleTheme: () => void;
  palette: ClassicPalette;
}

/** Persistent 38px top Desktop Classic accounting navigation bar. */
export function DesktopMenuBar({
  activeTab,
  onSelectTab,
  onToggleTheme,
  palette,
}: DesktopMenuBarProps) {
  return (
    <header
      style={{
        height: 38,
        padding: '0 14px',
        background: palette.chrome,
        borderBottom: `1px solid ${palette.border}`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexShrink: 0,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 4, height: '100%' }}>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 7, paddingRight: 10 }}>
          <SaldoMark size={20} />
          <span style={{ fontSize: 13.5, fontWeight: 700, color: palette.ink }}>Saldo</span>
        </div>

        <nav style={{ display: 'flex', alignItems: 'stretch', height: '100%', gap: 2 }}>
          {DESKTOP_TABS.map((tab) => {
            const active = tab.id === activeTab;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSelectTab(tab.id)}
                style={{
                  padding: '0 11px',
                  border: 'none',
                  borderBottom: active ? `2px solid ${palette.accentBg}` : '2px solid transparent',
                  background: active ? palette.bg : 'transparent',
                  color: active ? palette.ink : palette.muted,
                  fontSize: 12,
                  fontWeight: active ? 700 : 500,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                }}
              >
                {tab.label}
              </button>
            );
          })}
        </nav>
      </div>

      <button
        type="button"
        onClick={onToggleTheme}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 5,
          padding: '4px 10px',
          borderRadius: 3,
          border: `1px solid ${palette.border}`,
          background: palette.bg,
          color: palette.ink,
          fontSize: 11.5,
          fontWeight: 600,
          cursor: 'pointer',
        }}
      >
        {palette.dark ? <Sun size={12} /> : <Moon size={12} />}
        {palette.dark ? 'Claro' : 'Escuro'}
      </button>
    </header>
  );
}
