import { ChevronLeft, ChevronRight } from 'lucide-react';
import { addMonthsToKey, formatMonthLabel } from '@saldo/core';
import type { ModernPalette } from '@saldo/design-tokens';

/** Pill month stepper (`‹ Dezembro 2026 ›`) for Modern Desktop. */
export function ModernMonthStepper({
  p,
  month,
  onChange,
}: {
  p: ModernPalette;
  month: string;
  onChange: (m: string) => void;
}) {
  return (
    <div
      style={{
        height: 40,
        display: 'inline-flex',
        alignItems: 'center',
        gap: 6,
        padding: '0 8px',
        borderRadius: 12,
        background: p.surface,
        border: `1px solid ${p.border}`,
        color: p.ink,
        fontSize: 13.5,
        fontWeight: 600,
      }}
    >
      <button
        type="button"
        onClick={() => onChange(addMonthsToKey(month, -1))}
        style={{
          width: 28,
          height: 28,
          borderRadius: 8,
          background: 'transparent',
          border: 'none',
          color: p.muted,
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          cursor: 'pointer',
        }}
      >
        <ChevronLeft size={16} />
      </button>
      <span style={{ padding: '0 4px', whiteSpace: 'nowrap' }}>{formatMonthLabel(month)}</span>
      <button
        type="button"
        onClick={() => onChange(addMonthsToKey(month, 1))}
        style={{
          width: 28,
          height: 28,
          borderRadius: 8,
          background: 'transparent',
          border: 'none',
          color: p.muted,
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          cursor: 'pointer',
        }}
      >
        <ChevronRight size={16} />
      </button>
    </div>
  );
}
