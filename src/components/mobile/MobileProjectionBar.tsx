import ButtonBase from '@mui/material/ButtonBase';
import { ChevronUp } from 'lucide-react';
import { memo, useRef, useState } from 'react';
import { formatMonthLabel, type CashFlowProjectionRow } from '../../api/types';
import { usePrivacyMode } from '../../hooks/usePrivacyMode';
import type { ClassicPalette } from '../../theme/classicTokens';
import { triggerHaptic } from '../../utils/haptics';
import { AdaptiveModal } from '../shared/AdaptiveModal';
import { LedgerButton } from '../shared/LedgerButton';

const SWIPE_OPEN_DELTA_PX = 24;

interface MobileProjectionBarProps {
  projection4m: CashFlowProjectionRow[];
  palette: ClassicPalette;
  onOpenAnalytics: () => void;
}

/**
 * Compact swipeable / tappable `PROJEÇÃO (4 MESES)` peek bar above the bottom navigation
 * paired with its expandable 4-month projection Bottom Sheet.
 */
export const MobileProjectionBar = memo(function MobileProjectionBar({
  projection4m,
  palette,
  onOpenAnalytics,
}: MobileProjectionBarProps) {
  const [open, setOpen] = useState(false);
  const swipeStartYRef = useRef<number | null>(null);
  const { maskBrl } = usePrivacyMode();

  const lastProj = projection4m[projection4m.length - 1];

  const handleOpen = () => {
    triggerHaptic('selection');
    setOpen(true);
  };

  return (
    <>
      <ButtonBase
        type="button"
        aria-label="Abrir projeção de 4 meses"
        onClick={handleOpen}
        onTouchStart={(e) => {
          swipeStartYRef.current = e.touches[0]?.clientY ?? null;
        }}
        onTouchMove={(e) => {
          const startY = swipeStartYRef.current;
          const curY = e.touches[0]?.clientY;
          if (startY !== null && curY !== undefined && startY - curY > SWIPE_OPEN_DELTA_PX) {
            swipeStartYRef.current = null;
            handleOpen();
          }
        }}
        onTouchEnd={() => {
          swipeStartYRef.current = null;
        }}
        className="flex w-full shrink-0 touch-none select-none flex-col rounded-t-[10px] border-t border-saldo-border bg-saldo-head px-3 pt-1.5 pb-2 text-left shadow-[0_-4px_12px_rgba(0,0,0,0.1)] active:bg-saldo-hover-surface"
      >
        <div className="mx-auto mb-1 h-[3.5px] w-8 rounded-sm bg-saldo-border" />
        <div className="flex w-full items-center justify-between gap-2 text-[10.5px]">
          <span className="inline-flex items-center gap-1.5 text-saldo-ink">
            <strong>PROJEÇÃO (4 MESES)</strong>
            <ChevronUp size={13} className="text-saldo-muted" />
          </span>
          {lastProj && (
            <span className="tabular font-bold text-saldo-blue">
              {formatMonthLabel(lastProj.monthKey, true)}: {maskBrl(lastProj.endBalanceCents)}
            </span>
          )}
        </div>
      </ButtonBase>

      <AdaptiveModal
        platform="mobile"
        open={open}
        title="Projeção (4 meses)"
        onClose={() => setOpen(false)}
        palette={palette}
        footer={
          <LedgerButton
            palette={palette}
            variant="primary"
            fullWidth
            className="min-h-[42px]"
            onClick={() => {
              setOpen(false);
              onOpenAnalytics();
            }}
          >
            Ver Análises completas ›
          </LedgerButton>
        }
      >
        <div className="-m-3">
          {projection4m.map((p, idx) => (
            <div
              key={p.monthKey}
              className={`flex flex-col gap-1 border-b border-saldo-grid px-3.5 py-2.5 ${
                idx % 2 === 0 ? 'bg-saldo-row-even' : 'bg-saldo-row-odd'
              }`}
            >
              <div className="flex items-center justify-between text-[12.5px]">
                <strong className="text-saldo-ink">{formatMonthLabel(p.monthKey, true)}</strong>
                <strong className="tabular text-saldo-blue">
                  Final: {maskBrl(p.endBalanceCents)}
                </strong>
              </div>
              <div className="flex items-center justify-between text-[11px]">
                <span className="tabular text-saldo-green">
                  Entradas: {maskBrl(p.incomeCents, true)}
                </span>
                <span className="tabular text-saldo-red">
                  Saídas: {maskBrl(-p.expenseCents)}
                </span>
              </div>
            </div>
          ))}
        </div>
      </AdaptiveModal>
    </>
  );
});
