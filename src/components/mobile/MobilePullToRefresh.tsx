import { RefreshCw } from 'lucide-react';
import { memo, useCallback, useRef, useState, type ReactNode } from 'react';
import { triggerHaptic } from '../../utils/haptics';

const PULL_TRIGGER_PX = 52;
const PULL_MAX_PX = 72;
const REFRESH_BANNER_PX = 42;

interface MobilePullToRefreshProps {
  /** Async handler invoked when the user releases past the pull threshold. */
  onRefresh: () => Promise<void>;
  /** True when Google Drive sync is linked so the status label reflects cloud sync. */
  syncConnected: boolean;
  children: ReactNode;
}

/**
 * Native-feeling Pull-to-Refresh container for mobile scrollable views.
 * Drives pull strip height directly via DOM refs during touch moves so dragging
 * stays 60fps in Android WebView without per-pixel React re-renders.
 */
export const MobilePullToRefresh = memo(function MobilePullToRefresh({
  onRefresh,
  syncConnected,
  children,
}: MobilePullToRefreshProps) {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const stripRef = useRef<HTMLDivElement | null>(null);
  const iconRef = useRef<HTMLSpanElement | null>(null);

  const startXRef = useRef<number | null>(null);
  const startYRef = useRef<number | null>(null);
  const pullingRef = useRef(false);
  const pullDistRef = useRef(0);
  const armedRef = useRef(false);
  const refreshingRef = useRef(false);

  const [refreshing, setRefreshing] = useState(false);
  const [armed, setArmed] = useState(false);

  const setStripHeight = useCallback((px: number, animate: boolean) => {
    const strip = stripRef.current;
    if (!strip) return;
    strip.style.transition = animate ? 'height 180ms cubic-bezier(0.2, 0, 0, 1)' : 'none';
    strip.style.height = `${px}px`;
    if (iconRef.current && !refreshingRef.current) {
      const deg = Math.min(270, Math.round((px / PULL_TRIGGER_PX) * 180));
      iconRef.current.style.transform = `rotate(${deg}deg)`;
    }
  }, []);

  const handleTouchStart = useCallback((e: React.TouchEvent<HTMLDivElement>) => {
    if (refreshingRef.current) return;
    const scroller = scrollRef.current;
    if (!scroller || scroller.scrollTop > 1) return;
    const t = e.touches[0];
    if (!t) return;
    startXRef.current = t.clientX;
    startYRef.current = t.clientY;
    pullingRef.current = false;
    pullDistRef.current = 0;
    armedRef.current = false;
  }, []);

  const handleTouchMove = useCallback(
    (e: React.TouchEvent<HTMLDivElement>) => {
      if (refreshingRef.current) return;
      const startY = startYRef.current;
      const startX = startXRef.current;
      const scroller = scrollRef.current;
      if (startY === null || startX === null || !scroller) return;

      const t = e.touches[0];
      if (!t) return;
      const dx = t.clientX - startX;
      const dy = t.clientY - startY;

      if (!pullingRef.current) {
        if (scroller.scrollTop > 1 || dy <= 0) {
          startYRef.current = null;
          return;
        }
        if (dy > 8 && Math.abs(dy) > Math.abs(dx) * 1.4) {
          pullingRef.current = true;
        } else {
          return;
        }
      }

      if (dy <= 0) {
        pullDistRef.current = 0;
        setStripHeight(0, false);
        if (armedRef.current) {
          armedRef.current = false;
          setArmed(false);
        }
        return;
      }

      // Smooth rubber-band damping
      const damped = Math.min(PULL_MAX_PX, Math.round(dy * 0.48));
      pullDistRef.current = damped;
      setStripHeight(damped, false);

      const nowArmed = damped >= PULL_TRIGGER_PX;
      if (nowArmed !== armedRef.current) {
        armedRef.current = nowArmed;
        setArmed(nowArmed);
        if (nowArmed) {
          triggerHaptic('selection');
        }
      }
    },
    [setStripHeight],
  );

  const handleTouchEnd = useCallback(async () => {
    startXRef.current = null;
    startYRef.current = null;
    if (!pullingRef.current) return;
    pullingRef.current = false;

    const shouldTrigger = pullDistRef.current >= PULL_TRIGGER_PX;
    pullDistRef.current = 0;
    armedRef.current = false;
    setArmed(false);

    if (!shouldTrigger || refreshingRef.current) {
      setStripHeight(0, true);
      return;
    }

    refreshingRef.current = true;
    setRefreshing(true);
    setStripHeight(REFRESH_BANNER_PX, true);
    if (iconRef.current) {
      iconRef.current.style.transform = '';
    }

    try {
      await onRefresh();
    } finally {
      refreshingRef.current = false;
      setRefreshing(false);
      setStripHeight(0, true);
    }
  }, [onRefresh, setStripHeight]);

  const statusText = refreshing
    ? syncConnected
      ? 'Sincronizando com Google Drive...'
      : 'Atualizando lançamentos...'
    : armed
      ? syncConnected
        ? 'Solte para sincronizar com o Drive'
        : 'Solte para atualizar'
      : syncConnected
        ? 'Puxe para sincronizar'
        : 'Puxe para atualizar';

  return (
    <div
      ref={scrollRef}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={() => void handleTouchEnd()}
      onTouchCancel={() => void handleTouchEnd()}
      className="flex-1 overflow-y-auto overscroll-y-contain"
    >
      <div
        ref={stripRef}
        aria-live="polite"
        className="h-0 overflow-hidden border-saldo-blue-border bg-saldo-blue-bg"
      >
        <div className="flex h-[42px] items-center justify-center gap-2 border-b border-saldo-grid px-3 text-[11.5px] font-semibold text-saldo-blue">
          <span ref={iconRef} className="inline-flex items-center justify-center">
            <RefreshCw size={14} className={refreshing ? 'anim-spin' : ''} />
          </span>
          <span>{statusText}</span>
        </div>
      </div>

      {children}
    </div>
  );
});
