import BottomNavigation from '@mui/material/BottomNavigation';
import BottomNavigationAction from '@mui/material/BottomNavigationAction';
import Box from '@mui/material/Box';
import ButtonBase from '@mui/material/ButtonBase';
import {
  BarChart3,
  CalendarClock,
  ChevronUp,
  CreditCard,
  Landmark,
  LayoutGrid,
  MessageSquare,
  Mic,
  Plus,
  Settings,
  Table2,
} from 'lucide-react';
import { memo, useEffect, useRef, type PointerEvent as ReactPointerEvent } from 'react';
import type { ClassicPalette } from '../../theme/classicTokens';
import { triggerHaptic } from '../../utils/haptics';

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

const MORE_SUBSCREEN_META: Partial<
  Record<MobileMainTab, { label: string; Icon: typeof BarChart3 }>
> = {
  analytics: { label: 'Análises', Icon: BarChart3 },
  fixed: { label: 'Fixos', Icon: CalendarClock },
  consultas: { label: 'Consultas', Icon: MessageSquare },
  settings: { label: 'Config.', Icon: Settings },
};

/**
 * 5-slot Mobile Classic bottom bar backed by Material UI `BottomNavigation`.
 *
 * 5th-slot (`Mais`) behavior:
 * - Shows `Mais` on main tabs (`Razão`, `Contas`, `Cartões`) and on the `Mais` hub.
 * - On ANY sub-screen inside `Mais` (`Análises`, `Fixos`, `Consultas`, `Config.`),
 *   uniformly displays that active sub-screen's icon + label with a subtle menu cue,
 *   and tapping it always returns cleanly to the `Mais` hub.
 * - Center `+` button triggers Quick Actions on tap (`onClick`) and Voice entry on 450ms hold.
 */
export const MobileBottomNav = memo(function MobileBottomNav({
  activeTab,
  onSelectTab,
  onPressCenterAction,
  onLongPressVoice,
  palette,
}: MobileBottomNavProps) {
  const holdTimer = useRef<number | null>(null);
  const longPressed = useRef(false);
  const startPoint = useRef<{ x: number; y: number } | null>(null);

  const clearHold = () => {
    if (holdTimer.current !== null) {
      window.clearTimeout(holdTimer.current);
      holdTimer.current = null;
    }
    startPoint.current = null;
  };

  useEffect(() => clearHold, []);

  const handlePointerDown = (e: ReactPointerEvent<HTMLButtonElement>) => {
    longPressed.current = false;
    clearHold();
    startPoint.current = { x: e.clientX, y: e.clientY };
    holdTimer.current = window.setTimeout(() => {
      holdTimer.current = null;
      longPressed.current = true;
      triggerHaptic('medium');
      onLongPressVoice();
    }, 450);
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (!startPoint.current || holdTimer.current === null) return;
    const dx = Math.abs(e.clientX - startPoint.current.x);
    const dy = Math.abs(e.clientY - startPoint.current.y);
    if (dx > 12 || dy > 12) {
      clearHold();
    }
  };

  const handleCenterClick = () => {
    clearHold();
    if (longPressed.current) {
      longPressed.current = false;
      return;
    }
    triggerHaptic('light');
    onPressCenterAction();
  };

  const activeSub = MORE_SUBSCREEN_META[activeTab];
  const isMoreActive = activeTab === 'more' || Boolean(activeSub);
  const navValue: 'razao' | 'accounts' | 'cards' | 'more' = isMoreActive
    ? 'more'
    : (activeTab as 'razao' | 'accounts' | 'cards');

  const FifthIcon = activeSub ? activeSub.Icon : LayoutGrid;
  const fifthLabel = activeSub ? activeSub.label : 'Mais';

  const actionSx = (selected: boolean) => ({
    minWidth: 0,
    flex: 1,
    height: 56,
    px: '2px',
    py: 0,
    color: selected ? palette.accentFg : palette.muted,
    borderTop: selected ? `2px solid ${palette.accentFg}` : '2px solid transparent',
    gap: '3px',
    '&.Mui-selected': {
      color: palette.accentFg,
    },
    '& .MuiBottomNavigationAction-label': {
      fontSize: '10px',
      fontWeight: selected ? 700 : 500,
      lineHeight: 1.1,
      opacity: 1,
      transition: 'none',
    },
    '& .MuiBottomNavigationAction-label.Mui-selected': {
      fontSize: '10px',
      fontWeight: 700,
    },
  });

  return (
    <Box
      component="nav"
      className="safe-bottom"
      sx={{
        bgcolor: palette.chrome,
        borderTop: `1px solid ${palette.border}`,
        flexShrink: 0,
      }}
    >
      <BottomNavigation
        showLabels
        value={navValue}
        onChange={(_e, next: 'razao' | 'accounts' | 'cards' | 'more') => {
          triggerHaptic('selection');
          onSelectTab(next);
        }}
        sx={{
          height: 56,
          bgcolor: 'transparent',
          px: '4px',
          alignItems: 'center',
        }}
      >
        <BottomNavigationAction
          value="razao"
          label="Razão"
          icon={<Table2 size={18} strokeWidth={navValue === 'razao' ? 2.2 : 1.8} />}
          sx={actionSx(navValue === 'razao')}
        />
        <BottomNavigationAction
          value="accounts"
          label="Contas"
          icon={<Landmark size={18} strokeWidth={navValue === 'accounts' ? 2.2 : 1.8} />}
          sx={actionSx(navValue === 'accounts')}
        />

        {/* Center Quick-Action + Voice Hold Trigger */}
        <Box sx={{ width: 62, display: 'flex', justifyContent: 'center', alignItems: 'center', flexShrink: 0 }}>
          <ButtonBase
            aria-label="Novo lançamento ou entrada por voz"
            title="Toque para lançar · Segure para falar"
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={clearHold}
            onPointerCancel={clearHold}
            onPointerLeave={clearHold}
            onContextMenu={(e) => e.preventDefault()}
            onClick={handleCenterClick}
            sx={{
              position: 'relative',
              width: 48,
              height: 40,
              borderRadius: '4px',
              bgcolor: palette.accentBg,
              color: palette.accentInk,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              touchAction: 'manipulation',
              userSelect: 'none',
              WebkitUserSelect: 'none',
              '&:hover': { bgcolor: palette.hoverAccentBg },
            }}
          >
            <Plus size={20} strokeWidth={2.4} />
            <Box
              component="span"
              sx={{
                position: 'absolute',
                right: 3,
                bottom: 3,
                display: 'inline-flex',
                opacity: 0.88,
                pointerEvents: 'none',
              }}
            >
              <Mic size={9} />
            </Box>
          </ButtonBase>
        </Box>

        <BottomNavigationAction
          value="cards"
          label="Cartões"
          icon={<CreditCard size={18} strokeWidth={navValue === 'cards' ? 2.2 : 1.8} />}
          sx={actionSx(navValue === 'cards')}
        />
        <BottomNavigationAction
          value="more"
          label={
            activeSub ? (
              <Box component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: '2px' }}>
                {fifthLabel}
                <ChevronUp size={9} strokeWidth={2.4} />
              </Box>
            ) : (
              fifthLabel
            )
          }
          icon={<FifthIcon size={18} strokeWidth={navValue === 'more' ? 2.2 : 1.8} />}
          onClick={() => {
            if (activeTab !== 'more') {
              onSelectTab('more');
            }
          }}
          sx={actionSx(navValue === 'more')}
        />
      </BottomNavigation>
    </Box>
  );
});
