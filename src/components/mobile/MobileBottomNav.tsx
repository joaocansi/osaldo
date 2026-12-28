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
  Plus,
  Settings,
  Table2,
} from 'lucide-react';
import { memo } from 'react';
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
  /** Opens `Novo lançamento` directly on tap. */
  onPressCenterAction: () => void;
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
 * Center `+` button opens `Novo lançamento` directly with tactile ripple + haptic feedback.
 */
export const MobileBottomNav = memo(function MobileBottomNav({
  activeTab,
  onSelectTab,
  onPressCenterAction,
  palette,
}: MobileBottomNavProps) {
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

        {/* Center Direct `+` New Transaction Trigger */}
        <Box sx={{ width: 62, display: 'flex', justifyContent: 'center', alignItems: 'center', flexShrink: 0 }}>
          <ButtonBase
            aria-label="Novo lançamento"
            title="Novo lançamento"
            onClick={() => {
              triggerHaptic('light');
              onPressCenterAction();
            }}
            className="inline-flex h-10 w-12 select-none items-center justify-center rounded border-0 bg-saldo-accent-bg text-saldo-accent-ink transition-transform duration-100 active:scale-95"
          >
            <Plus size={20} strokeWidth={2.4} />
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
