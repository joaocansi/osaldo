import { Check, RotateCcw, Trash2 } from 'lucide-react';
import { memo, useCallback, useRef } from 'react';
import {
  formatDayMonth,
  type FinanceAccount,
  type FinanceTransaction,
} from '../../api/types';
import { usePrivacyMode } from '../../hooks/usePrivacyMode';
import type { ClassicPalette } from '../../theme/classicTokens';
import { triggerHaptic } from '../../utils/haptics';
import { CategoryIcon } from '../shared/CategoryIcon';
import { MethodIcon } from '../shared/MethodIcon';
import { StatusBadge } from '../shared/StatusBadge';

const SWIPE_MAX_PX = 96;
const SWIPE_TRIGGER_PX = 62;
const HORIZONTAL_LOCK_PX = 10;

interface MobileSwipeableTxRowProps {
  tx: FinanceTransaction;
  method?: FinanceAccount;
  runningBalanceCents?: number;
  isOdd: boolean;
  palette: ClassicPalette;
  onPress: (tx: FinanceTransaction) => void;
  onTogglePaid?: (tx: FinanceTransaction) => void;
  onRequestDelete: (tx: FinanceTransaction) => void;
}

/**
 * Swipeable Classic Ledger row for mobile lists:
 * - Swipe right -> toggle Paid / Pending (emerald green tray)
 * - Swipe left -> request Delete (crimson red tray, always confirmed safely)
 * - Tap -> inspect full details in `MobileTransactionSheet`
 *
 * Uses direct DOM transforms via ref during active touch dragging for smooth 60fps
 * performance in Android WebView without hijacking vertical scroll gestures.
 */
export const MobileSwipeableTxRow = memo(function MobileSwipeableTxRow({
  tx,
  method,
  runningBalanceCents,
  isOdd,
  palette,
  onPress,
  onTogglePaid,
  onRequestDelete,
}: MobileSwipeableTxRowProps) {
  const { maskBrl, maskPlain } = usePrivacyMode();
  const rowRef = useRef<HTMLDivElement | null>(null);
  const startXRef = useRef<number | null>(null);
  const startYRef = useRef<number | null>(null);
  const modeRef = useRef<'idle' | 'swipe' | 'scroll'>('idle');
  const offsetRef = useRef(0);
  const crossedRef = useRef(false);
  const suppressClickRef = useRef(false);

  const canTogglePaid = Boolean(onTogglePaid) && tx.type !== 'cardPayment';
  const isIncome = tx.type === 'income';
  const isPaid = tx.status === 'paid';

  const applyOffset = useCallback((px: number, animate: boolean) => {
    const el = rowRef.current;
    if (!el) return;
    el.style.transition = animate ? 'transform 170ms cubic-bezier(0.2, 0, 0, 1)' : 'none';
    el.style.transform = px === 0 ? '' : `translate3d(${px}px, 0, 0)`;
  }, []);

  const handleTouchStart = useCallback((e: React.TouchEvent<HTMLDivElement>) => {
    const t = e.touches[0];
    if (!t) return;
    startXRef.current = t.clientX;
    startYRef.current = t.clientY;
    modeRef.current = 'idle';
    offsetRef.current = 0;
    crossedRef.current = false;
  }, []);

  const handleTouchMove = useCallback(
    (e: React.TouchEvent<HTMLDivElement>) => {
      const startX = startXRef.current;
      const startY = startYRef.current;
      if (startX === null || startY === null || modeRef.current === 'scroll') return;

      const t = e.touches[0];
      if (!t) return;
      const dx = t.clientX - startX;
      const dy = t.clientY - startY;

      if (modeRef.current === 'idle') {
        if (Math.abs(dy) > HORIZONTAL_LOCK_PX && Math.abs(dy) >= Math.abs(dx)) {
          modeRef.current = 'scroll';
          return;
        }
        if (Math.abs(dx) > HORIZONTAL_LOCK_PX && Math.abs(dx) > Math.abs(dy) * 1.25) {
          modeRef.current = 'swipe';
        } else {
          return;
        }
      }

      const maxRight = canTogglePaid ? SWIPE_MAX_PX : 0;
      const clamped = Math.max(-SWIPE_MAX_PX, Math.min(maxRight, dx));
      offsetRef.current = clamped;
      applyOffset(clamped, false);

      const nowCrossed = Math.abs(clamped) >= SWIPE_TRIGGER_PX;
      if (nowCrossed && !crossedRef.current) {
        crossedRef.current = true;
        triggerHaptic('selection');
      } else if (!nowCrossed && crossedRef.current) {
        crossedRef.current = false;
      }
    },
    [canTogglePaid, applyOffset],
  );

  const handleTouchEnd = useCallback(() => {
    const finalOffset = offsetRef.current;
    const wasSwiping = modeRef.current === 'swipe';

    startXRef.current = null;
    startYRef.current = null;
    modeRef.current = 'idle';
    offsetRef.current = 0;
    crossedRef.current = false;

    if (!wasSwiping) return;

    suppressClickRef.current = true;
    setTimeout(() => {
      suppressClickRef.current = false;
    }, 180);

    applyOffset(0, true);

    if (finalOffset >= SWIPE_TRIGGER_PX && canTogglePaid && onTogglePaid) {
      onTogglePaid(tx);
    } else if (finalOffset <= -SWIPE_TRIGGER_PX) {
      triggerHaptic('medium');
      onRequestDelete(tx);
    }
  }, [applyOffset, canTogglePaid, onTogglePaid, onRequestDelete, tx]);

  return (
    <div className="relative overflow-hidden border-b border-saldo-grid">
      {/* Left Swipe Action Tray: Paid / Pending */}
      {canTogglePaid && (
        <div
          aria-hidden="true"
          className={`absolute inset-y-0 left-0 flex w-24 flex-col items-center justify-center gap-0.5 text-white ${
            isPaid ? 'bg-saldo-amber' : 'bg-saldo-green'
          }`}
        >
          {isPaid ? <RotateCcw size={16} /> : <Check size={17} strokeWidth={2.5} />}
          <span className="text-[10.5px] font-bold">
            {isPaid ? 'Pendente' : isIncome ? 'Recebido' : 'Pago'}
          </span>
        </div>
      )}

      {/* Right Swipe Action Tray: Delete */}
      <div
        aria-hidden="true"
        className="absolute inset-y-0 right-0 flex w-24 flex-col items-center justify-center gap-0.5 bg-saldo-danger-bg text-saldo-danger-ink"
      >
        <Trash2 size={16} />
        <span className="text-[10.5px] font-bold">Excluir</span>
      </div>

      {/* Foreground Sliding Ledger Row */}
      <div
        ref={rowRef}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={handleTouchEnd}
        onClick={() => {
          if (suppressClickRef.current) return;
          onPress(tx);
        }}
        className={`ledger-row relative flex cursor-pointer flex-col gap-1.5 px-3 py-2.5 ${
          isOdd ? 'bg-saldo-row-odd' : 'bg-saldo-row-even'
        }`}
      >
        {/* Strip 1: Category Icon + Description + Prominent Amount */}
        <div className="flex items-start justify-between gap-2.5">
          <div className="flex min-w-0 flex-1 items-start gap-2">
            <span className="mt-0.5 inline-flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-[3px] border border-saldo-grid bg-saldo-toolbar">
              <CategoryIcon category={tx.category} size={12} color={palette.muted} />
            </span>
            <div className="line-clamp-2 text-[12.5px] font-semibold leading-[1.3] text-saldo-ink">
              {tx.name}
            </div>
          </div>

          <span
            className={`tabular shrink-0 whitespace-nowrap text-[13.5px] font-extrabold ${
              isIncome ? 'text-saldo-green' : 'text-saldo-red'
            }`}
          >
            {maskBrl(isIncome ? tx.amountCents : -tx.amountCents, isIncome)}
          </span>
        </div>

        {/* Strip 2: Status + Recurrence + Date + Payment Method | Running Balance */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 flex-wrap items-center gap-[5px] text-[10.5px] text-saldo-muted">
            <StatusBadge
              label={isPaid ? 'PAGO' : 'PEND'}
              tone={isPaid ? 'green' : 'amber'}
              palette={palette}
              onClick={canTogglePaid && onTogglePaid ? () => onTogglePaid(tx) : undefined}
            />
            {tx.installmentCount > 1 && (
              <StatusBadge
                label={`${tx.installmentNumber}/${tx.installmentCount}`}
                tone="blue"
                palette={palette}
              />
            )}
            {(tx.seriesId || tx.recurrence === 'monthly') && (
              <StatusBadge label="∞" tone="blue" palette={palette} />
            )}
            <span className="tabular">{formatDayMonth(tx.date)}</span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1">
              <MethodIcon kind={method?.kind} size={11} color={palette.muted} />
              <span>{method?.name ?? 'Removido'}</span>
            </span>
          </div>

          {runningBalanceCents !== undefined && (
            <span className="tabular shrink-0 whitespace-nowrap text-[10px] text-saldo-muted">
              Acum. {maskPlain(runningBalanceCents)}
            </span>
          )}
        </div>
      </div>
    </div>
  );
});
