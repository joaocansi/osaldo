import { BarChart3, CreditCard, Landmark, LayoutGrid, Mic, Plus, Table2 } from 'lucide-react';
import { useRef } from 'react';
import type { ClassicPalette } from '../../theme/classicTokens';

export type MobileMainTab =
  | 'razao'
  | 'accounts'
  | 'cards'
  | 'analytics'
  | 'fixed'
  | 'consultas'
  | 'more'
  | 'settings';

interface MobileBottomNavProps {
  activeTab: MobileMainTab;
  onSelectTab: (tab: MobileMainTab) => void;
  /** Short tap opens quick action sheet (Manual / Microfone / Transferir). */
  onPressCenterAction: () => void;
  /** Long press on center `+` jumps straight to Voice (Microphone) entry! */
  onLongPressVoice: () => void;
  palette: ClassicPalette;
}

/**
 * 5-slot Mobile Classic bottom bar respecting Android gesture bar insets.
 * Center `+` button includes a microphone indicator: tap for quick menu or hold to speak.
 */
export function MobileBottomNav({
  activeTab,
  onSelectTab,
  onPressCenterAction,
  onLongPressVoice,
  palette,
}: MobileBottomNavProps) {
  const holdTimer = useRef<number | null>(null);
  const longPressed = useRef(false);

  const startHold = () => {
    longPressed.current = false;
    holdTimer.current = window.setTimeout(() => {
      longPressed.current = true;
      onLongPressVoice();
    }, 450);
  };

  const endHold = () => {
    if (holdTimer.current !== null) {
      window.clearTimeout(holdTimer.current);
      holdTimer.current = null;
    }
    if (!longPressed.current) {
      onPressCenterAction();
    }
  };

  const tabBtn = (id: MobileMainTab, label: string, Icon: typeof Table2, isActive: boolean) => (
    <button
      key={id}
      type="button"
      onClick={() => onSelectTab(id)}
      style={{
        flex: 1,
        height: 54,
        border: 'none',
        borderTop: isActive ? `2px solid ${palette.accentBg}` : '2px solid transparent',
        background: 'transparent',
        color: isActive ? palette.accentBg : palette.muted,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 3,
        cursor: 'pointer',
        padding: 0,
      }}
    >
      <Icon size={18} strokeWidth={isActive ? 2.2 : 1.8} />
      <span style={{ fontSize: 10, fontWeight: isActive ? 700 : 500 }}>{label}</span>
    </button>
  );

  const isMoreFamily = activeTab === 'more' || activeTab === 'fixed' || activeTab === 'consultas' || activeTab === 'settings';

  return (
    <nav
      className="safe-bottom"
      style={{
        background: palette.chrome,
        borderTop: `1px solid ${palette.border}`,
        flexShrink: 0,
      }}
    >
      <div
        style={{
          height: 56,
          display: 'flex',
          alignItems: 'center',
          padding: '0 4px',
        }}
      >
        {tabBtn('razao', 'Razão', Table2, activeTab === 'razao')}
        {tabBtn('accounts', 'Contas', Landmark, activeTab === 'accounts')}

        <div style={{ width: 62, display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
          <button
            type="button"
            aria-label="Novo lançamento ou entrada por voz"
            title="Toque para lançar · Segure para falar"
            onPointerDown={startHold}
            onPointerUp={endHold}
            onPointerLeave={() => {
              if (holdTimer.current !== null) {
                window.clearTimeout(holdTimer.current);
                holdTimer.current = null;
              }
            }}
            style={{
              position: 'relative',
              width: 48,
              height: 40,
              borderRadius: 4,
              border: 'none',
              background: palette.accentBg,
              color: palette.accentInk,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
            }}
          >
            <Plus size={20} strokeWidth={2.4} />
            <span
              style={{
                position: 'absolute',
                right: 3,
                bottom: 3,
                display: 'inline-flex',
                opacity: 0.88,
              }}
            >
              <Mic size={9} />
            </span>
          </button>
        </div>

        {tabBtn('cards', 'Cartões', CreditCard, activeTab === 'cards')}
        {tabBtn(
          activeTab === 'analytics' ? 'analytics' : 'more',
          activeTab === 'analytics' ? 'Análises' : 'Mais',
          activeTab === 'analytics' ? BarChart3 : LayoutGrid,
          isMoreFamily || activeTab === 'analytics',
        )}
      </div>
    </nav>
  );
}
