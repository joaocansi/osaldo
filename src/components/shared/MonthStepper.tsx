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
  palette,
  compact = false,
  onPressLabel,
}: MonthStepperProps) {
  const controlHeight = compact ? 34 : 30;
  const btnStyle = {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: compact ? 32 : 28,
    height: controlHeight,
    padding: 0,
    borderRadius: 3,
    border: `1px solid ${palette.border}`,
    background: palette.bg,
    color: palette.ink,
    cursor: 'pointer',
    flexShrink: 0,
  } as const;

  const labelContent = formatMonthLabel(monthKey, compact);

  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
      <button
        type="button"
        aria-label="Mês anterior"
        onClick={() => {
          if (compact) triggerHaptic('selection');
          onChangeMonth(shiftMonthKey(monthKey, -1));
        }}
        className="ledger-btn ledger-btn--secondary"
        style={btnStyle}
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
          className="ledger-btn ledger-btn--ghost"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            height: controlHeight,
            minWidth: compact ? 82 : 134,
            padding: compact ? '0 6px' : '0 10px',
            fontSize: 12.5,
            fontWeight: 700,
            lineHeight: 1,
            color: palette.ink,
            background: compact ? 'transparent' : palette.bg,
            border: compact ? `1px solid transparent` : `1px solid ${palette.border}`,
            borderRadius: 3,
            whiteSpace: 'nowrap',
            cursor: 'pointer',
          }}
        >
          {labelContent}
        </button>
      ) : (
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            height: controlHeight,
            minWidth: compact ? 82 : 134,
            padding: compact ? '0 4px' : '0 10px',
            fontSize: 12.5,
            fontWeight: 700,
            lineHeight: 1,
            color: palette.ink,
            background: compact ? 'transparent' : palette.bg,
            border: compact ? 'none' : `1px solid ${palette.border}`,
            borderRadius: 3,
            whiteSpace: 'nowrap',
          }}
        >
          {labelContent}
        </span>
      )}
      <button
        type="button"
        aria-label="Próximo mês"
        onClick={() => {
          if (compact) triggerHaptic('selection');
          onChangeMonth(shiftMonthKey(monthKey, 1));
        }}
        className="ledger-btn ledger-btn--secondary"
        style={btnStyle}
      >
        <ChevronRight size={compact ? 16 : 14} />
      </button>
    </div>
  );
}
