import { centsToInputDisplay, formatCentsDigitsInput } from '@saldo/core';
import type { ClassicPalette } from '@saldo/design-tokens';

/**
 * Sharp 34px Ledger Classic BRL currency input.
 * Rejects all non-numeric characters and formats live as `1.111,11` (integer cents).
 */
export function LedgerCurrencyInput({
  p,
  label,
  cents,
  onChangeCents,
  placeholder = '0,00',
  onEnter,
}: {
  p: ClassicPalette;
  label?: string;
  cents: number;
  onChangeCents: (cents: number) => void;
  placeholder?: string;
  onEnter?: () => void;
}) {
  const display = centsToInputDisplay(cents);

  return (
    <label style={{ display: 'flex', flexDirection: 'column', gap: 4, width: '100%' }}>
      {label && <span style={{ fontSize: 11, fontWeight: 600, color: p.muted }}>{label}</span>}
      <div
        style={{
          height: 34,
          padding: '0 10px',
          background: p.bg,
          border: `1px solid ${p.border}`,
          borderRadius: 3,
          display: 'flex',
          alignItems: 'center',
          gap: 6,
        }}
      >
        <span style={{ fontSize: 12, fontWeight: 600, color: p.muted }}>R$</span>
        <input
          type="text"
          inputMode="numeric"
          value={display}
          placeholder={placeholder}
          onChange={(e) => {
            const parsed = formatCentsDigitsInput(e.target.value);
            onChangeCents(parsed.cents);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && onEnter) onEnter();
          }}
          style={{
            flex: 1,
            height: '100%',
            border: 'none',
            outline: 'none',
            background: 'transparent',
            color: p.ink,
            fontSize: 13,
            fontWeight: 600,
            fontVariantNumeric: 'tabular-nums',
            width: '100%',
          }}
        />
      </div>
    </label>
  );
}
