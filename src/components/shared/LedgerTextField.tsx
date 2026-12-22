import type { InputHTMLAttributes } from 'react';
import type { ClassicPalette } from '../../theme/classicTokens';

interface LedgerTextFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  palette: ClassicPalette;
  mono?: boolean;
  tall?: boolean;
}

/** Clean Classic bordered text input with optional uppercase accounting label. */
export function LedgerTextField({
  label,
  palette,
  mono = false,
  tall = false,
  style,
  ...rest
}: LedgerTextFieldProps) {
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
      <input
        {...rest}
        className={mono ? 'mono' : undefined}
        style={{
          height: tall ? 44 : 36,
          padding: '0 10px',
          borderRadius: 3,
          border: `1px solid ${palette.border}`,
          background: palette.bg,
          color: palette.ink,
          fontSize: tall ? 14 : 13,
          outline: 'none',
          width: '100%',
          ...style,
        }}
      />
    </label>
  );
}
