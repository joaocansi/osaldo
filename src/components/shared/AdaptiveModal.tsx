import Dialog from '@mui/material/Dialog';
import IconButton from '@mui/material/IconButton';
import SwipeableDrawer from '@mui/material/SwipeableDrawer';
import { X } from 'lucide-react';
import { useMemo, useRef, type FormEvent, type ReactNode } from 'react';
import { handleAdaptiveFormKeyDown } from '../../hooks/useFormNavigation';
import { useMobileBackHandler } from '../../hooks/useMobileBackHandler';
import { blurActiveElement, useKeyboardOpen } from '../../hooks/useMobileViewport';
import type { PlatformKind } from '../../hooks/usePlatform';
import type { ClassicPalette } from '../../theme/classicTokens';
import { MobileKeyboardAccessory } from '../mobile/MobileKeyboardAccessory';

export interface AdaptiveModalProps {
  open: boolean;
  platform: PlatformKind;
  title: string;
  onClose: () => void;
  /** Optional form submit handler; enables native Enter-to-submit (Desktop) and smart Next/Done (Mobile). */
  onSubmit?: () => void;
  palette: ClassicPalette;
  /** Desktop Dialog max width in pixels (default 500). */
  width?: number;
  /** Mobile SwipeableDrawer tall height mode (default false -> 84dvh, true -> 92dvh). */
  fullHeight?: boolean;
  children: ReactNode;
  footer?: ReactNode;
}

const NOOP = () => {
  // Swipe-to-open is controlled explicitly by triggers.
};

const MOBILE_TRANSITION_DURATION = { enter: 210, exit: 170 } as const;
const DESKTOP_TRANSITION_DURATION = { enter: 140, exit: 110 } as const;
const MOBILE_MODAL_PROPS = { keepMounted: false } as const;

const MOBILE_CLOSE_BTN_SX = { width: 38, height: 38 } as const;
const DESKTOP_CLOSE_BTN_SX = { width: 28, height: 28 } as const;

const MOBILE_PAPER_BASE = {
  width: '100%',
  maxWidth: 480,
  mx: 'auto',
  borderTopLeftRadius: '14px',
  borderTopRightRadius: '14px',
  borderTop: '1px solid var(--saldo-border)',
  bgcolor: 'var(--saldo-bg)',
  backgroundImage: 'none',
  display: 'flex',
  flexDirection: 'column',
  overflow: 'hidden',
  boxShadow: '0 -4px 12px rgba(0, 0, 0, 0.22)',
  willChange: 'transform',
  contain: 'layout style',
} as const;

const MOBILE_BACKDROP = {
  sx: {
    backgroundColor: 'rgba(8, 11, 16, 0.62)',
    willChange: 'opacity',
  },
} as const;

const MOBILE_SLOT_PROPS_COMPACT = {
  backdrop: MOBILE_BACKDROP,
  paper: {
    sx: {
      ...MOBILE_PAPER_BASE,
      maxHeight: '86dvh',
    },
  },
} as const;

const MOBILE_SLOT_PROPS_FULL = {
  backdrop: MOBILE_BACKDROP,
  paper: {
    sx: {
      ...MOBILE_PAPER_BASE,
      maxHeight: '94dvh',
    },
  },
} as const;

const MOBILE_SLOT_PROPS_KEYBOARD = {
  backdrop: MOBILE_BACKDROP,
  paper: {
    sx: {
      ...MOBILE_PAPER_BASE,
      maxHeight: '98dvh',
    },
  },
} as const;

/**
 * Unified Classic Ledger modal container powered by Material UI:
 * - Desktop: MUI `Dialog` (focus trap, Esc, Portal, fast transition, crisp 4px radius).
 * - Mobile: MUI `SwipeableDrawer` (`anchor="bottom"`, native swipe-down dismiss, Android
 *   back-button stacking, automatic keyboard-aware resizing, smart `Enter` -> Next field
 *   traversal, and compact keyboard accessory toolbar).
 */
export function AdaptiveModal({
  open,
  platform,
  title,
  onClose,
  onSubmit,
  palette,
  width = 500,
  fullHeight = false,
  children,
  footer,
}: AdaptiveModalProps) {
  const isMobile = platform === 'mobile';
  const keyboardOpen = useKeyboardOpen();
  const contentContainerRef = useRef<HTMLDivElement | null>(null);

  const handleCloseClean = () => {
    if (isMobile) blurActiveElement();
    onClose();
  };

  useMobileBackHandler(isMobile && open, () => {
    handleCloseClean();
    return true;
  });

  const desktopSlotProps = useMemo(
    () => ({
      backdrop: {
        sx: {
          backgroundColor: 'rgba(10, 15, 25, 0.56)',
        },
      },
      paper: {
        sx: {
          width: '100%',
          maxWidth: width,
          maxHeight: '90vh',
          m: 2,
          borderRadius: '4px',
          border: '1px solid var(--saldo-border)',
          bgcolor: 'var(--saldo-bg)',
          backgroundImage: 'none',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        },
      },
    }),
    [width],
  );

  const bodyAndFooter = (
    <div
      ref={contentContainerRef}
      style={{
        display: 'flex',
        flexDirection: 'column',
        flex: 1,
        minHeight: 0,
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          flex: 1,
          minHeight: 0,
          overflowY: 'auto',
          overflowX: 'hidden',
          overscrollBehavior: 'contain',
          WebkitOverflowScrolling: 'touch',
          touchAction: 'pan-y',
          padding: isMobile ? 12 : 16,
          paddingBottom: isMobile && keyboardOpen ? 20 : isMobile ? 12 : 16,
          display: 'flex',
          flexDirection: 'column',
          gap: isMobile ? 10 : 12,
          background: palette.bg,
        }}
      >
        {children}
      </div>

      {isMobile && <MobileKeyboardAccessory containerRef={contentContainerRef} palette={palette} />}

      {footer && (
        <div
          className={isMobile && !keyboardOpen ? 'safe-bottom' : undefined}
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: isMobile ? 'stretch' : 'flex-end',
            gap: 8,
            padding: isMobile
              ? keyboardOpen
                ? '7px 12px'
                : '10px 12px'
              : '10px 14px',
            background: isMobile ? palette.chrome : palette.toolbar,
            borderTop: `1px solid ${palette.border}`,
            flexShrink: 0,
          }}
        >
          {footer}
        </div>
      )}
    </div>
  );

  const wrappedBody = onSubmit ? (
    <form
      noValidate
      onKeyDown={(e) => handleAdaptiveFormKeyDown(e, { isMobile, onSubmit })}
      onSubmit={(e: FormEvent) => {
        e.preventDefault();
        if (isMobile) blurActiveElement();
        onSubmit();
      }}
      style={{
        display: 'flex',
        flexDirection: 'column',
        flex: 1,
        minHeight: 0,
        overflow: 'hidden',
      }}
    >
      {bodyAndFooter}
    </form>
  ) : (
    bodyAndFooter
  );

  if (isMobile) {
    const mobileSlots = keyboardOpen
      ? MOBILE_SLOT_PROPS_KEYBOARD
      : fullHeight
        ? MOBILE_SLOT_PROPS_FULL
        : MOBILE_SLOT_PROPS_COMPACT;

    return (
      <SwipeableDrawer
        anchor="bottom"
        open={open}
        onClose={handleCloseClean}
        onOpen={NOOP}
        disableSwipeToOpen
        disableDiscovery
        hysteresis={0.28}
        minFlingVelocity={250}
        transitionDuration={MOBILE_TRANSITION_DURATION}
        ModalProps={MOBILE_MODAL_PROPS}
        slotProps={mobileSlots}
      >
        <div
          style={{
            flexShrink: 0,
            background: palette.bg,
            userSelect: 'none',
            WebkitUserSelect: 'none',
            touchAction: 'none',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'center', paddingTop: 9, paddingBottom: 4 }}>
            <div style={{ width: 40, height: 4, borderRadius: 2, background: palette.border }} />
          </div>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '2px 10px 8px 12px',
              borderBottom: `1px solid ${palette.border}`,
            }}
          >
            <span
              style={{
                fontSize: 12,
                fontWeight: 700,
                letterSpacing: '0.03em',
                color: palette.ink,
              }}
            >
              {title.toUpperCase()}
            </span>
            <IconButton
              aria-label="Fechar"
              onClick={handleCloseClean}
              size="small"
              sx={MOBILE_CLOSE_BTN_SX}
            >
              <X size={18} />
            </IconButton>
          </div>
        </div>

        {wrappedBody}
      </SwipeableDrawer>
    );
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullWidth
      maxWidth={false}
      transitionDuration={DESKTOP_TRANSITION_DURATION}
      slotProps={desktopSlotProps}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '9px 14px',
          background: palette.chrome,
          borderBottom: `1px solid ${palette.border}`,
          flexShrink: 0,
        }}
      >
        <span
          style={{
            fontSize: 12,
            fontWeight: 700,
            letterSpacing: '0.04em',
            color: palette.ink,
          }}
        >
          {title.toUpperCase()}
        </span>
        <IconButton
          aria-label="Fechar"
          onClick={onClose}
          size="small"
          sx={DESKTOP_CLOSE_BTN_SX}
        >
          <X size={16} />
        </IconButton>
      </div>

      {wrappedBody}
    </Dialog>
  );
}
