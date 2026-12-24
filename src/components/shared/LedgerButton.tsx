import Button from '@mui/material/Button';
import { Loader2 } from 'lucide-react';
import type { ButtonHTMLAttributes, ReactNode } from 'react';
import type { ClassicPalette } from '../../theme/classicTokens';

interface LedgerButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'color'> {
  palette: ClassicPalette;
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  compact?: boolean;
  fullWidth?: boolean;
  loading?: boolean;
  children: ReactNode;
}

const BASE_COMPACT = {
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: '6px',
  px: '9px',
  py: '4px',
  minHeight: 28,
  minWidth: 0,
  borderRadius: '3px',
  fontSize: 11.5,
  fontWeight: 600,
  whiteSpace: 'nowrap',
  lineHeight: 1.25,
  textTransform: 'none',
} as const;

const BASE_REGULAR = {
  ...BASE_COMPACT,
  px: '12px',
  py: '7px',
  minHeight: 34,
  fontSize: 12.5,
} as const;

const VARIANT_STYLES = {
  primary: {
    bgcolor: 'var(--saldo-accent-bg)',
    color: 'var(--saldo-accent-ink)',
    border: '1px solid var(--saldo-accent-bg)',
    '&:hover': {
      bgcolor: 'var(--saldo-hover-accent-bg)',
      borderColor: 'var(--saldo-hover-accent-bg)',
    },
    '&.Mui-disabled[data-loading="true"]': {
      bgcolor: 'var(--saldo-accent-bg)',
      color: 'var(--saldo-accent-ink)',
      borderColor: 'var(--saldo-accent-bg)',
      opacity: 0.82,
    },
  },
  danger: {
    bgcolor: 'var(--saldo-danger-bg)',
    color: 'var(--saldo-danger-ink)',
    border: '1px solid var(--saldo-danger-bg)',
    '&:hover': {
      bgcolor: 'var(--saldo-danger-bg)',
      filter: 'brightness(0.92)',
    },
    '&.Mui-disabled[data-loading="true"]': {
      bgcolor: 'var(--saldo-danger-bg)',
      color: 'var(--saldo-danger-ink)',
      borderColor: 'var(--saldo-danger-bg)',
      opacity: 0.82,
    },
  },
  ghost: {
    bgcolor: 'transparent',
    color: 'var(--saldo-muted)',
    border: '1px solid transparent',
    '&:hover': {
      bgcolor: 'var(--saldo-hover-surface)',
      color: 'var(--saldo-ink)',
    },
    '&.Mui-disabled[data-loading="true"]': {
      color: 'var(--saldo-muted)',
      opacity: 0.78,
    },
  },
  secondary: {
    bgcolor: 'var(--saldo-bg)',
    color: 'var(--saldo-ink)',
    border: '1px solid var(--saldo-border)',
    '&:hover': {
      bgcolor: 'var(--saldo-hover-surface)',
      borderColor: 'var(--saldo-hover-border)',
    },
    '&.Mui-disabled[data-loading="true"]': {
      bgcolor: 'var(--saldo-bg)',
      color: 'var(--saldo-ink)',
      borderColor: 'var(--saldo-border)',
      opacity: 0.8,
    },
  },
} as const;

// Pre-composed static sx presets (8 total) so Emotion caches each rule once forever.
const BUTTON_SX = {
  compact: {
    primary: { ...BASE_COMPACT, ...VARIANT_STYLES.primary },
    secondary: { ...BASE_COMPACT, ...VARIANT_STYLES.secondary },
    danger: { ...BASE_COMPACT, ...VARIANT_STYLES.danger },
    ghost: { ...BASE_COMPACT, ...VARIANT_STYLES.ghost },
  },
  regular: {
    primary: { ...BASE_REGULAR, ...VARIANT_STYLES.primary },
    secondary: { ...BASE_REGULAR, ...VARIANT_STYLES.secondary },
    danger: { ...BASE_REGULAR, ...VARIANT_STYLES.danger },
    ghost: { ...BASE_REGULAR, ...VARIANT_STYLES.ghost },
  },
} as const;

/**
 * Crisp 3px-radius Classic Ledger button backed by Material UI `Button`.
 * Defaults to `type="button"` so buttons inside `<form>` modals never accidentally submit
 * unless explicitly marked `type="submit"`.
 */
export function LedgerButton({
  palette: _palette,
  variant = 'secondary',
  compact = false,
  fullWidth = false,
  loading = false,
  style,
  disabled,
  className,
  type = 'button',
  children,
  ...rest
}: LedgerButtonProps) {
  const muiVariant =
    variant === 'primary' || variant === 'danger'
      ? 'contained'
      : variant === 'ghost'
        ? 'text'
        : 'outlined';
  const muiColor =
    variant === 'primary' ? 'primary' : variant === 'danger' ? 'error' : 'inherit';

  return (
    <Button
      type={type}
      variant={muiVariant}
      color={muiColor}
      disableElevation
      fullWidth={fullWidth}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      data-loading={loading ? 'true' : undefined}
      className={className}
      {...rest}
      sx={compact ? BUTTON_SX.compact[variant] : BUTTON_SX.regular[variant]}
      style={style}
    >
      {loading && <Loader2 size={compact ? 12 : 14} className="anim-spin" aria-hidden="true" />}
      {children}
    </Button>
  );
}
