import { ChevronLeft, ChevronRight } from 'lucide-react';
import { formatMonthLabel, shiftMonthKey } from '../../api/types';
import type { ClassicPalette } from '../../theme/classicTokens';

interface MonthStepperProps {
  monthKey: string;
  onChangeMonth: (next: string) => void;
  palette: ClassicPalette;
  compact?: boolean;
}

/**
 * Month navigation control (`< Dezembro 2026 >` or `< Dez 2026 >`).
 * Arrow buttons and month label share the exact same height for crisp horizontal alignment.
 */
export function MonthStepper({
  monthKey,
  onChangeMonth,
  palette,
  compact = false,
}: MonthStepperProps) {
  const controlHeight = compact ? 28 : 30;
  const btnStyle = {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: compact ? 26 : 28,
    height: controlHeight,
    padding: 0,
    borderRadius: 3,
    border: `1px solid ${palette.border}`,
    background: palette.bg,
    color: palette.ink,
    cursor: 'pointer',
    flexShrink: 0,
  } as const;

  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
      <button
        type="button"
        aria-label="Mês anterior"
        onClick={() => onChangeMonth(shiftMonthKey(monthKey, -1))}
        className="ledger-btn ledger-btn--secondary"
        style={btnStyle}
      >
        <ChevronLeft size={14} />
      </button>
      <span
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          height: controlHeight,
          minWidth: compact ? 84 : 134,
          padding: compact ? '0 4px' : '0 10px',
          fontSize: compact ? 12.5 : 12.5,
          fontWeight: 700,
          lineHeight: 1,
          color: palette.ink,
          background: compact ? 'transparent' : palette.bg,
          border: compact ? 'none' : `1px solid ${palette.border}`,
          borderRadius: 3,
          whiteSpace: 'nowrap',
        }}
      >
        {formatMonthLabel(monthKey, compact)}
      </span>
      <button
        type="button"
        aria-label="Próximo mês"
        onClick={() => onChangeMonth(shiftMonthKey(monthKey, 1))}
        className="ledger-btn ledger-btn--secondary"
        style={btnStyle}
      >
        <ChevronRight size={14} />
      </button>
    </div>
  );
}
