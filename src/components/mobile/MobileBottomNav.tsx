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
  Loader2,
  MessageSquare,
  Mic,
  Plus,
  Settings,
  Table2,
  Trash2,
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
  /** Short tap opens `Novo lançamento` directly. */
  onPressCenterAction: () => void;
  /** Whether hold-to-talk audio entry is enabled in Mobile Settings. */
  voiceEnabled: boolean;
  /** Active WhatsApp-style push-to-talk recording state. */
  recording: boolean;
  /** True while the transcript is being processed by AI. */
  processing: boolean;
  /** True when user dragged left far enough to cancel the ongoing recording. */
  recordingCancelled: boolean;
  /** Triggered after 220ms hold when `voiceEnabled` is true. Returns true if recording started. */
  onStartVoiceHold: () => boolean;
  /** Updates slide-left cancel indicator while holding `+`. */
  onUpdateVoiceDrag: (cancelled: boolean) => void;
  /** Triggered when finger releases `+` after hold recording started. */
  onReleaseVoiceHold: (cancelled: boolean) => void;
  palette: ClassicPalette;
}

const HOLD_ACTIVATION_MS = 220;
const SLIDE_CANCEL_DELTA_PX = 72;

const MORE_SUBSCREEN_META: Partial<
  Record<MobileMainTab, { label: string; Icon: typeof BarChart3 }>
> = {
  analytics: { label: 'Análises', Icon: BarChart3 },
  fixed: { label: 'Fixos', Icon: CalendarClock },
  consultas: { label: 'Consultas', Icon: MessageSquare },
  settings: { label: 'Config.', Icon: Settings },
};

/**
 * 5-slot Mobile Classic bottom bar backed by Material UI `BottomNavigation` (Approach B1):
 * - Elevated center `+` button sits comfortably above the bottom bar top edge (~28dp+ above
 *   Android's bottom gesture pill to stay clear of Google Circle to Search).
 * - Short tap opens `Novo lançamento` directly.
 * - When `voiceEnabled` is on, holding `+` (>= 220ms) starts WhatsApp-style push-to-talk audio
 *   recording, sliding left cancels, and releasing stops and sends the speech to AI.
 */
export const MobileBottomNav = memo(function MobileBottomNav({
  activeTab,
  onSelectTab,
  onPressCenterAction,
  voiceEnabled,
  recording,
  processing,
  recordingCancelled,
  onStartVoiceHold,
  onUpdateVoiceDrag,
  onReleaseVoiceHold,
  palette,
}: MobileBottomNavProps) {
  const holdTimer = useRef<number | null>(null);
  const holdActiveRef = useRef(false);
  const cancelledRef = useRef(false);
  const suppressNextClickRef = useRef(false);
  const startPoint = useRef<{ x: number; y: number } | null>(null);
  const activePointerId = useRef<number | null>(null);

  const clearHoldTimer = () => {
    if (holdTimer.current !== null) {
      window.clearTimeout(holdTimer.current);
      holdTimer.current = null;
    }
  };

  useEffect(() => clearHoldTimer, []);

  const handlePointerDown = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (!voiceEnabled || processing) return;
    clearHoldTimer();
    holdActiveRef.current = false;
    cancelledRef.current = false;
    suppressNextClickRef.current = false;
    startPoint.current = { x: e.clientX, y: e.clientY };
    activePointerId.current = e.pointerId;
    const buttonEl = e.currentTarget;

    holdTimer.current = window.setTimeout(() => {
      holdTimer.current = null;
      suppressNextClickRef.current = true;
      triggerHaptic('medium');
      const started = onStartVoiceHold();
      if (started) {
        holdActiveRef.current = true;
        try {
          buttonEl.setPointerCapture(e.pointerId);
        } catch {
          // Ignore pointer capture errors on synthetic events.
        }
      }
    }, HOLD_ACTIVATION_MS);
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (!startPoint.current) return;
    if (!holdActiveRef.current) {
      const dx = Math.abs(e.clientX - startPoint.current.x);
      const dy = Math.abs(e.clientY - startPoint.current.y);
      if (dx > 16 || dy > 16) {
        clearHoldTimer();
      }
      return;
    }
    const slideLeft = startPoint.current.x - e.clientX;
    const nextCancelled = slideLeft > SLIDE_CANCEL_DELTA_PX;
    if (nextCancelled !== cancelledRef.current) {
      cancelledRef.current = nextCancelled;
      triggerHaptic('selection');
      onUpdateVoiceDrag(nextCancelled);
    }
  };

  const finishPointer = (e: ReactPointerEvent<HTMLButtonElement>, forceCancel = false) => {
    clearHoldTimer();
    startPoint.current = null;
    if (activePointerId.current !== null) {
      try {
        if (e.currentTarget.hasPointerCapture(activePointerId.current)) {
          e.currentTarget.releasePointerCapture(activePointerId.current);
        }
      } catch {
        // Ignore capture release errors.
      }
      activePointerId.current = null;
    }
    if (holdActiveRef.current) {
      holdActiveRef.current = false;
      const shouldCancel = forceCancel || cancelledRef.current;
      cancelledRef.current = false;
      onReleaseVoiceHold(shouldCancel);
    }
  };

  const handleCenterClick = () => {
    clearHoldTimer();
    if (suppressNextClickRef.current) {
      suppressNextClickRef.current = false;
      return;
    }
    if (processing) return;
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
      className="safe-bottom relative z-20 overflow-visible"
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
          overflow: 'visible',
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

        {/* Elevated Center `+` Button (Approach B1) */}
        <div className="relative flex w-[68px] shrink-0 items-center justify-center overflow-visible">
          <ButtonBase
            aria-label={
              voiceEnabled ? 'Novo lançamento ou segure para falar' : 'Novo lançamento'
            }
            title={
              voiceEnabled
                ? 'Toque para lançar · Segure para gravar áudio'
                : 'Novo lançamento'
            }
            disabled={processing}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={(e) => finishPointer(e, false)}
            onPointerCancel={(e) => finishPointer(e, true)}
            onContextMenu={(e) => e.preventDefault()}
            onClick={handleCenterClick}
            className={`relative -mt-6 inline-flex h-12 w-12 select-none items-center justify-center rounded-xl border transition-transform duration-100 ${
              processing
                ? 'border-saldo-border bg-saldo-head text-saldo-accent-fg shadow-md ring-4 ring-saldo-chrome'
                : recording
                  ? recordingCancelled
                    ? 'scale-105 border-saldo-muted bg-saldo-muted text-saldo-accent-ink shadow-lg ring-4 ring-saldo-chrome'
                    : 'scale-110 border-saldo-danger-bg bg-saldo-danger-bg text-saldo-danger-ink shadow-xl ring-4 ring-saldo-red-bg'
                  : 'border-saldo-accent-bg bg-saldo-accent-bg text-saldo-accent-ink shadow-md ring-4 ring-saldo-chrome active:scale-95'
            }`}
          >
            {processing ? (
              <Loader2 size={20} className="anim-spin" />
            ) : recording ? (
              recordingCancelled ? (
                <Trash2 size={20} strokeWidth={2.2} />
              ) : (
                <Mic size={22} strokeWidth={2.3} />
              )
            ) : (
              <Plus size={22} strokeWidth={2.5} />
            )}

            {voiceEnabled && !recording && !processing && (
              <span className="pointer-events-none absolute -right-1 -bottom-1 inline-flex h-[18px] w-[18px] items-center justify-center rounded-full border border-saldo-border bg-saldo-bg text-saldo-accent-fg shadow-sm">
                <Mic size={10} strokeWidth={2.4} />
              </span>
            )}
          </ButtonBase>
        </div>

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
