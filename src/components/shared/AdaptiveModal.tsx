import Dialog from '@mui/material/Dialog';
import IconButton from '@mui/material/IconButton';
import SwipeableDrawer from '@mui/material/SwipeableDrawer';
import { X } from 'lucide-react';
import { useMemo, type FormEvent, type ReactNode } from 'react';
import { useMobileBackHandler } from '../../hooks/useMobileBackHandler';
import { blurActiveElement, useKeyboardOpen } from '../../hooks/useMobileViewport';
import type { PlatformKind } from '../../hooks/usePlatform';
import type { ClassicPalette } from '../../theme/classicTokens';

export interface AdaptiveModalProps {
  open: boolean;
  platform: PlatformKind;
  title: string;
  onClose: () => void;
  /** Optional form submit handler; enables native Enter-to-submit and `type="submit"` CTA. */
  onSubmit?: () => void;
  palette: ClassicPalette;
  /** Desktop Dialog max width in pixels (default 500). */
  width?: number;
  /** Mobile SwipeableDrawer tall height mode (default false -> 86dvh, true -> 94dvh). */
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
 *   back-button stacking, and keyboard-aware height adaptation).
 */
export function AdaptiveModal({
  open,
  platform,
  title,
  onClose,
  onSubmit,
  palette: _palette,
  width = 500,
  fullHeight = false,
  children,
  footer,
}: AdaptiveModalProps) {
  const isMobile = platform === 'mobile';
  const keyboardOpen = useKeyboardOpen();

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

  const bodyClasses = isMobile
    ? `flex flex-1 min-h-0 flex-col gap-2.5 overflow-y-auto overflow-x-hidden overscroll-contain touch-pan-y bg-saldo-bg p-3 ${
        keyboardOpen
          ? 'pb-5'
          : !footer
            ? 'pb-[calc(24px+env(safe-area-inset-bottom,0px))]'
            : ''
      }`
    : 'flex flex-1 min-h-0 flex-col gap-3 overflow-y-auto overflow-x-hidden overscroll-contain bg-saldo-bg p-4';

  const footerClasses = isMobile
    ? `${
        keyboardOpen
          ? 'py-2'
          : 'pt-3 pb-[calc(22px+env(safe-area-inset-bottom,0px))]'
      } flex shrink-0 items-center justify-stretch gap-2 border-t border-saldo-border bg-saldo-chrome px-3`
    : 'flex shrink-0 items-center justify-end gap-2 border-t border-saldo-border bg-saldo-toolbar px-3.5 py-2.5';

  const bodyAndFooter = (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <div className={bodyClasses}>{children}</div>
      {footer && <div className={footerClasses}>{footer}</div>}
    </div>
  );

  const wrappedBody = onSubmit ? (
    <form
      noValidate
      onSubmit={(e: FormEvent) => {
        e.preventDefault();
        if (isMobile) blurActiveElement();
        onSubmit();
      }}
      className="flex min-h-0 flex-1 flex-col overflow-hidden"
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
        <div className="shrink-0 touch-none select-none bg-saldo-bg">
          <div className="flex justify-center pt-[9px] pb-1">
            <div className="h-1 w-10 rounded-[2px] bg-saldo-border" />
          </div>
          <div className="flex items-center justify-between border-b border-saldo-border pt-0.5 pr-2.5 pb-2 pl-3">
            <span className="text-xs font-bold tracking-[0.03em] text-saldo-ink">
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
      <div className="flex shrink-0 items-center justify-between border-b border-saldo-border bg-saldo-chrome px-3.5 py-[9px]">
        <span className="text-xs font-bold tracking-[0.04em] text-saldo-ink">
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
