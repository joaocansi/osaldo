import { ChevronLeft, ChevronRight } from 'lucide-react';
import { formatMonthLabel, shiftMonthKey } from '../../api/types';
import type { ClassicPalette } from '../../theme/classicTokens';
import { triggerHaptic } from '../../utils/haptics';

interface MonthStepperProps {
  monthKey: string;
  onChangeMonth: (next: string) => void;
  palette: ClassicPalette;
  compact?: boolean;
  /** Optional click handler on the month label (e.g., open a quick month/year sheet on mobile). */
  onPressLabel?: () => void;
}

/**
 * Month navigation control (`< Dezembro 2026 >` or `< Dez 2026 >`).
 * Arrow buttons and month label share the exact same height for crisp horizontal alignment.
 */
export function MonthStepper({
  monthKey,
  onChangeMonth,
  palette: _palette,
  compact = false,
  onPressLabel,
}: MonthStepperProps) {
  const btnClasses = `ledger-btn ledger-btn--secondary inline-flex shrink-0 cursor-pointer items-center justify-center rounded-[3px] border border-saldo-border bg-saldo-bg p-0 text-saldo-ink ${
    compact ? 'h-[34px] w-8' : 'h-[30px] w-7'
  }`;

  const labelBaseClasses = `inline-flex items-center justify-center whitespace-nowrap rounded-[3px] text-[12.5px] font-bold leading-none text-saldo-ink ${
    compact
      ? 'h-[34px] min-w-[82px] bg-transparent'
      : 'h-[30px] min-w-[134px] border border-saldo-border bg-saldo-bg px-2.5'
  }`;

  const labelContent = formatMonthLabel(monthKey, compact);

  return (
    <div className="inline-flex items-center gap-1">
      <button
        type="button"
        aria-label="Mês anterior"
        onClick={() => {
          if (compact) triggerHaptic('selection');
          onChangeMonth(shiftMonthKey(monthKey, -1));
        }}
        className={btnClasses}
      >
        <ChevronLeft size={compact ? 16 : 14} />
      </button>
      {onPressLabel ? (
        <button
          type="button"
          aria-label="Selecionar mês e ano"
          onClick={() => {
            if (compact) triggerHaptic('light');
            onPressLabel();
          }}
          className={`ledger-btn ledger-btn--ghost cursor-pointer ${labelBaseClasses} ${
            compact ? 'border border-transparent px-1.5' : ''
          }`}
        >
          {labelContent}
        </button>
      ) : (
        <span className={`${labelBaseClasses} ${compact ? 'px-1' : ''}`}>{labelContent}</span>
      )}
      <button
        type="button"
        aria-label="Próximo mês"
        onClick={() => {
          if (compact) triggerHaptic('selection');
          onChangeMonth(shiftMonthKey(monthKey, 1));
        }}
        className={btnClasses}
      >
        <ChevronRight size={compact ? 16 : 14} />
      </button>
    </div>
  );
}
