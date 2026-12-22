import { formatPlainNumber } from '../../api/types';
import type { ClassicPalette } from '../../theme/classicTokens';

interface LedgerCurrencyInputProps {
  label?: string;
  valueCents: number;
  onChangeCents: (cents: number) => void;
  palette: ClassicPalette;
  large?: boolean;
  autoFocus?: boolean;
}

/**
 * Strict integer-cent BRL currency input.
 * Typing `111111` displays `1.111,11` and rejects every non-numeric character.
 */
export function LedgerCurrencyInput({
  label,
  valueCents,
  onChangeCents,
  palette,
  large = false,
  autoFocus = false,
}: LedgerCurrencyInputProps) {
  const handleChange = (raw: string) => {
    const digits = raw.replace(/\D/g, '').slice(0, 12);
    onChangeCents(digits ? Number(digits) : 0);
  };

  return (
    <label style={{ display: 'flex', flexDirection: 'column', gap: 4, width: '100%' }}>
      {label && (
        <span
          style={{
            fontSize: 10,
            fontWeight: 700,
            letterSpacing: '0.04em',
            textTransform: 'uppercase',
            color: palette.muted,
          }}
        >
          {label}
        </span>
      )}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          height: large ? 52 : 38,
          padding: large ? '0 14px' : '0 10px',
          borderRadius: 3,
          border: `1.5px solid ${palette.accentBg}`,
          background: large ? palette.toolbar : palette.bg,
        }}
      >
        <span
          className="mono"
          style={{ fontSize: large ? 15 : 13, fontWeight: 700, color: palette.muted }}
        >
          R$
        </span>
        <input
          type="text"
          inputMode="numeric"
          autoFocus={autoFocus}
          value={formatPlainNumber(valueCents)}
          onChange={(e) => handleChange(e.target.value)}
          className="mono"
          style={{
            flex: 1,
            border: 'none',
            background: 'transparent',
            color: palette.ink,
            textAlign: 'right',
            fontSize: large ? 22 : 15,
            fontWeight: 700,
            outline: 'none',
          }}
        />
      </div>
    </label>
  );
}
