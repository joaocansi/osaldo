import type { ButtonHTMLAttributes, ReactNode } from 'react';
import type { ClassicPalette } from '../../theme/classicTokens';

interface LedgerButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  palette: ClassicPalette;
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  compact?: boolean;
  fullWidth?: boolean;
  children: ReactNode;
}

/** Crisp 3px-radius Classic Ledger button shared across Desktop & Mobile. */
export function LedgerButton({
  palette,
  variant = 'secondary',
  compact = false,
  fullWidth = false,
  style,
  disabled,
  children,
  ...rest
}: LedgerButtonProps) {
  const colors = {
    primary: { bg: palette.accentBg, fg: palette.accentInk, bd: palette.accentBg },
    secondary: { bg: palette.bg, fg: palette.ink, bd: palette.border },
    danger: { bg: palette.red, fg: '#FFFFFF', bd: palette.red },
    ghost: { bg: 'transparent', fg: palette.muted, bd: 'transparent' },
  }[variant];

  return (
    <button
      type="button"
      disabled={disabled}
      {...rest}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        padding: compact ? '4px 9px' : '7px 12px',
        minHeight: compact ? 28 : 34,
        width: fullWidth ? '100%' : undefined,
        borderRadius: 3,
        border: `1px solid ${colors.bd}`,
        background: colors.bg,
        color: colors.fg,
        fontSize: compact ? 11.5 : 12.5,
        fontWeight: 600,
        cursor: disabled ? 'not-allowed' : 'pointer',
        opacity: disabled ? 0.55 : 1,
        whiteSpace: 'nowrap',
        ...style,
      }}
    >
      {children}
    </button>
  );
}
