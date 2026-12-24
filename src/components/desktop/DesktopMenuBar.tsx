import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import { Moon, Sun } from 'lucide-react';
import { memo } from 'react';
import type { ClassicPalette } from '../../theme/classicTokens';
import { LedgerButton } from '../shared/LedgerButton';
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

const TABS_SLOT_PROPS = {
  indicator: {
    sx: {
      height: 2,
      bgcolor: 'var(--saldo-accent-fg)',
    },
  },
} as const;

const TABS_SX = {
  minHeight: 38,
  height: 38,
  '& .MuiTabs-flexContainer': {
    height: '100%',
    gap: '2px',
  },
  '& .MuiTabScrollButton-root': {
    width: 24,
    color: 'var(--saldo-muted)',
  },
} as const;

const TAB_SX = {
  minHeight: 38,
  minWidth: 'auto',
  px: '11px',
  py: 0,
  fontSize: 12,
  fontWeight: 500,
  textTransform: 'none',
  color: 'var(--saldo-muted)',
  borderRadius: 0,
  '&:hover': {
    bgcolor: 'var(--saldo-hover-surface)',
    color: 'var(--saldo-ink)',
  },
  '&.Mui-selected': {
    bgcolor: 'var(--saldo-bg)',
    color: 'var(--saldo-ink)',
    fontWeight: 700,
  },
} as const;

const THEME_BTN_STYLE = { minHeight: 26, padding: '3px 10px', fontSize: 11.5 } as const;

interface DesktopMenuBarProps {
  activeTab: DesktopTabId;
  onSelectTab: (tab: DesktopTabId) => void;
  onToggleTheme: () => void;
  palette: ClassicPalette;
}

/** Persistent 38px Desktop Classic accounting navigation bar backed by Material UI `Tabs`. */
export const DesktopMenuBar = memo(function DesktopMenuBar({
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
        gap: 8,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 4, height: '100%', minWidth: 0, flex: 1 }}>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 7, paddingRight: 10, flexShrink: 0 }}>
          <SaldoMark size={20} />
          <span style={{ fontSize: 13.5, fontWeight: 700, color: palette.ink }}>Saldo</span>
        </div>

        <Tabs
          value={activeTab}
          onChange={(_e, next: DesktopTabId) => onSelectTab(next)}
          variant="scrollable"
          scrollButtons="auto"
          aria-label="Navegação principal"
          slotProps={TABS_SLOT_PROPS}
          sx={TABS_SX}
        >
          {DESKTOP_TABS.map((tab) => (
            <Tab key={tab.id} value={tab.id} label={tab.label} sx={TAB_SX} />
          ))}
        </Tabs>
      </div>

      <LedgerButton
        palette={palette}
        compact
        title={palette.dark ? 'Mudar para tema claro' : 'Mudar para tema escuro'}
        onClick={onToggleTheme}
        style={THEME_BTN_STYLE}
      >
        {palette.dark ? <Sun size={12} /> : <Moon size={12} />}
        {palette.dark ? 'Claro' : 'Escuro'}
      </LedgerButton>
    </header>
  );
});
