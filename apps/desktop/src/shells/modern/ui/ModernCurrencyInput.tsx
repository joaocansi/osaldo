import { centsToInputDisplay, formatCentsDigitsInput } from '@saldo/core';
import type { ModernPalette } from '@saldo/design-tokens';

/**
 * Strict digits-only live Brazilian BRL currency input for Modern Desktop.
 * Typing `111111` formats live as `1.111,11` and rejects all non-numeric characters.
 */
export function ModernCurrencyInput({
  p,
  label,
  cents,
  onChangeCents,
  onEnter,
}: {
  p: ModernPalette;
  label?: string;
  cents: number;
  onChangeCents: (nextCents: number) => void;
  onEnter?: () => void;
}) {
  const display = cents > 0 ? centsToInputDisplay(cents) : '';

  const handleChange = (raw: string) => {
    const { cents: next } = formatCentsDigitsInput(raw);
    onChangeCents(next);
  };

  return (
    <label style={{ display: 'flex', flexDirection: 'column', gap: 5, width: '100%' }}>
      {label && (
        <span style={{ fontSize: 12, fontWeight: 600, color: p.muted }}>
          {label}
        </span>
      )}
      <div
        style={{
          height: 40,
          padding: '0 12px',
          borderRadius: 11,
          background: p.surfaceAlt,
          border: `1px solid ${p.border}`,
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          boxSizing: 'border-box',
        }}
      >
        <span style={{ fontSize: 13, fontWeight: 700, color: p.muted, userSelect: 'none' }}>R$</span>
        <input
          type="text"
          inputMode="numeric"
          value={display}
          placeholder="0,00"
          onKeyDown={(e) => {
            if (e.key === 'Enter' && onEnter) {
              e.preventDefault();
              onEnter();
              return;
            }
            if (
              e.ctrlKey ||
              e.metaKey ||
              e.altKey ||
              ['Backspace', 'Delete', 'Tab', 'ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)
            ) {
              return;
            }
            if (!/^\d$/.test(e.key)) {
              e.preventDefault();
            }
          }}
          onChange={(e) => handleChange(e.target.value)}
          style={{
            border: 'none',
            outline: 'none',
            background: 'transparent',
            color: p.ink,
            fontSize: 14,
            fontWeight: 700,
            fontVariantNumeric: 'tabular-nums',
            width: '100%',
            textAlign: 'right',
          }}
        />
      </div>
    </label>
  );
}
