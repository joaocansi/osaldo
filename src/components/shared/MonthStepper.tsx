import { ChevronLeft, ChevronRight } from 'lucide-react';
import { formatMonthLabel, shiftMonthKey } from '../../api/types';
import type { ClassicPalette } from '../../theme/classicTokens';

interface MonthStepperProps {
  monthKey: string;
  onChangeMonth: (next: string) => void;
  palette: ClassicPalette;
  compact?: boolean;
}

/** Month navigation control (`< Dezembro 2026 >` or `< Dez 2026 >`). */
export function MonthStepper({
  monthKey,
  onChangeMonth,
  palette,
  compact = false,
}: MonthStepperProps) {
  const btnStyle = {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: compact ? 28 : 30,
    height: compact ? 30 : 32,
    borderRadius: 3,
    border: `1px solid ${palette.border}`,
    background: palette.bg,
    color: palette.ink,
    cursor: 'pointer',
  } as const;

  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
      <button
        type="button"
        aria-label="Mês anterior"
        onClick={() => onChangeMonth(shiftMonthKey(monthKey, -1))}
        style={btnStyle}
      >
        <ChevronLeft size={14} />
      </button>
      <span
        style={{
          minWidth: compact ? 84 : 124,
          textAlign: 'center',
          fontSize: compact ? 12.5 : 13,
          fontWeight: 700,
          color: palette.ink,
          padding: compact ? '0 4px' : '5px 10px',
          background: compact ? 'transparent' : palette.bg,
          border: compact ? 'none' : `1px solid ${palette.border}`,
          borderRadius: 3,
        }}
      >
        {formatMonthLabel(monthKey, compact)}
      </span>
      <button
        type="button"
        aria-label="Próximo mês"
        onClick={() => onChangeMonth(shiftMonthKey(monthKey, 1))}
        style={btnStyle}
      >
        <ChevronRight size={14} />
      </button>
    </div>
  );
}
