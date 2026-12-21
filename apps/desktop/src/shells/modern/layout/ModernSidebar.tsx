import {
  BarChart3,
  CalendarClock,
  CreditCard,
  Home,
  Landmark,
  Moon,
  PieChart,
  ReceiptText,
  Settings,
  Sparkles,
  Sun,
} from 'lucide-react';
import { formatBRL, type FinanceAccount } from '@saldo/core';
import {
  resolveCardVisualTheme,
  type ModernPalette,
} from '@saldo/design-tokens';
import { useCashAccounts, useCreditCards, useSaldo } from '@saldo/shared-hooks';
import { SaldoMark } from '../ui/SaldoMark';

export type ModernNavId =
  | 'home'
  | 'extrato'
  | 'accounts'
  | 'cards'
  | 'fixed'
  | 'budgets'
  | 'analytics'
  | 'assistant'
  | 'settings';

const NAV_ITEMS: Array<{ id: ModernNavId; label: string; icon: typeof Home }> = [
  { id: 'home', label: 'Início', icon: Home },
  { id: 'extrato', label: 'Extrato', icon: ReceiptText },
  { id: 'accounts', label: 'Contas', icon: Landmark },
  { id: 'cards', label: 'Cartões', icon: CreditCard },
  { id: 'fixed', label: 'Fixos', icon: CalendarClock },
  { id: 'budgets', label: 'Orçamentos', icon: PieChart },
  { id: 'analytics', label: 'Análises', icon: BarChart3 },
  { id: 'assistant', label: 'Assistente', icon: Sparkles },
];

/**
 * Flutter-faithful Modern Navigation Sidebar with SaldoMark SVG emblem,
 * lucide-react icons, live CONTAS & CARTÕES summary groups with bank color dots,
 * and bottom Configurações + Theme toggle.
 */
export function ModernSidebar({
  p,
  active,
  onSelect,
  onSelectAccount,
}: {
  p: ModernPalette;
  active: ModernNavId;
  onSelect: (id: ModernNavId) => void;
  onSelectAccount: (acc: FinanceAccount) => void;
}) {
  const { store } = useSaldo();
  const { overviews, totals: cash } = useCashAccounts();
  const { summaries: cards, totals: cardTotals } = useCreditCards();

  return (
    <aside
      style={{
        width: 248,
        background: p.sidebar,
        borderRight: `1px solid ${p.border}`,
        padding: '18px 14px 14px',
        display: 'flex',
        flexDirection: 'column',
        gap: 14,
        flexShrink: 0,
      }}
    >
      {/* Brand header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '2px 6px' }}>
        <SaldoMark size={30} />
        <span style={{ fontSize: 17, fontWeight: 800, letterSpacing: '-0.03em', color: p.ink }}>
          Saldo
        </span>
      </div>

      {/* Primary Navigation */}
      <nav style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
          const isAct = active === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelect(id)}
              style={{
                height: 38,
                padding: '0 11px',
                borderRadius: 10,
                border: 'none',
                background: isAct ? (p.dark ? '#1C212C' : '#111318') : 'transparent',
                color: isAct ? '#FFFFFF' : p.muted,
                fontSize: 13.5,
                fontWeight: isAct ? 600 : 500,
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                cursor: 'pointer',
              }}
            >
              <Icon size={17} strokeWidth={isAct ? 2.2 : 1.8} />
              <span>{label}</span>
            </button>
          );
        })}
      </nav>

      {/* Live Accounts & Cards Snapshot */}
      <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 14, paddingTop: 6, borderTop: `1px solid ${p.border}` }}>
        <div>
          <button
            type="button"
            onClick={() => onSelect('accounts')}
            style={{ width: '100%', padding: '4px 8px', background: 'transparent', border: 'none', display: 'flex', justifyContent: 'space-between', fontSize: 11, fontWeight: 700, letterSpacing: '0.06em', color: p.muted, cursor: 'pointer' }}
          >
            <span>CONTAS</span>
            <span style={{ fontVariantNumeric: 'tabular-nums' }}>
              {formatBRL(cash.isFutureMonth ? cash.projectedCents : cash.balanceCents)}
            </span>
          </button>
          {overviews.slice(0, 5).map((o) => {
            const dot = resolveCardVisualTheme(o.account.name).swatch;
            const displayBal = cash.isFutureMonth ? o.projectedBalanceCents : o.currentBalanceCents;
            return (
              <button
                key={o.account.id}
                type="button"
                onClick={() => onSelectAccount(o.account)}
                style={{ width: '100%', padding: '5px 8px', background: 'transparent', border: 'none', display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}
              >
                <span style={{ width: 7, height: 7, borderRadius: 99, background: dot, flexShrink: 0 }} />
                <span style={{ flex: 1, textAlign: 'left', fontSize: 12.5, color: p.muted, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {o.account.name}
                </span>
                <span style={{ fontSize: 12, fontWeight: 700, color: displayBal < 0 ? p.red : p.ink, fontVariantNumeric: 'tabular-nums' }}>
                  {formatBRL(displayBal)}
                </span>
              </button>
            );
          })}
        </div>

        <div>
          <button
            type="button"
            onClick={() => onSelect('cards')}
            style={{ width: '100%', padding: '4px 8px', background: 'transparent', border: 'none', display: 'flex', justifyContent: 'space-between', fontSize: 11, fontWeight: 700, letterSpacing: '0.06em', color: p.muted, cursor: 'pointer' }}
          >
            <span>CARTÕES</span>
            <span style={{ fontVariantNumeric: 'tabular-nums', color: cardTotals.totalOpenInvoicesCents > 0 ? p.red : p.muted }}>
              {formatBRL(cardTotals.totalOpenInvoicesCents)}
            </span>
          </button>
          {cards.slice(0, 5).map((c) => {
            const dot = resolveCardVisualTheme(c.card.name, c.card.cardStyle).swatch;
            return (
              <button
                key={c.card.id}
                type="button"
                onClick={() => onSelectAccount(c.card)}
                style={{ width: '100%', padding: '5px 8px', background: 'transparent', border: 'none', display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}
              >
                <span style={{ width: 7, height: 7, borderRadius: 99, background: dot, flexShrink: 0 }} />
                <span style={{ flex: 1, textAlign: 'left', fontSize: 12.5, color: p.muted, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {c.card.name}
                </span>
                <span style={{ fontSize: 12, fontWeight: 600, color: c.remainingCents > 0 ? p.red : p.muted, fontVariantNumeric: 'tabular-nums' }}>
                  {formatBRL(c.remainingCents)}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Bottom Settings + Theme Switch */}
      <div style={{ paddingTop: 10, borderTop: `1px solid ${p.border}`, display: 'flex', alignItems: 'center', gap: 6 }}>
        <button
          type="button"
          onClick={() => onSelect('settings')}
          style={{
            flex: 1,
            height: 36,
            padding: '0 10px',
            borderRadius: 10,
            border: 'none',
            background: active === 'settings' ? (p.dark ? '#1C212C' : '#111318') : 'transparent',
            color: active === 'settings' ? '#FFFFFF' : p.muted,
            fontSize: 13,
            fontWeight: 600,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            cursor: 'pointer',
          }}
        >
          <Settings size={16} />
          <span>Configurações</span>
        </button>
        <button
          type="button"
          title={p.dark ? 'Mudar para Claro' : 'Mudar para Escuro'}
          onClick={() => void store.updateAppearance({ themeMode: p.dark ? 'light' : 'dark' })}
          style={{
            width: 36,
            height: 36,
            borderRadius: 10,
            border: `1px solid ${p.border}`,
            background: p.surfaceAlt,
            color: p.ink,
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
          }}
        >
          {p.dark ? <Sun size={16} /> : <Moon size={16} />}
        </button>
      </div>
    </aside>
  );
}
