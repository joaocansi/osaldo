import { addMonthsToKey, formatMonthLabel } from '@saldo/core';
import type { ClassicPalette } from '@saldo/design-tokens';
import { LedgerButton } from './LedgerButton';

/** Exact 30px inline month stepper (`‹ Dezembro 2026 ›`). */
export function ClassicMonthStepper({
  p,
  month,
  onChange,
}: {
  p: ClassicPalette;
  month: string;
  onChange: (m: string) => void;
}) {
  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
      <LedgerButton p={p} label="‹" onClick={() => onChange(addMonthsToKey(month, -1))} />
      <div
        style={{
          height: 30,
          padding: '0 12px',
          background: p.bg,
          border: `1px solid ${p.border}`,
          borderRadius: 3,
          display: 'inline-flex',
          alignItems: 'center',
          fontSize: 12.5,
          fontWeight: 700,
          color: p.ink,
          whiteSpace: 'nowrap',
        }}
      >
        {formatMonthLabel(month)}
      </div>
      <LedgerButton p={p} label="›" onClick={() => onChange(addMonthsToKey(month, 1))} />
    </div>
  );
}
