import type { ReactNode } from 'react';
import type { ModernPalette } from '@saldo/design-tokens';

/** Rounded pill/action button with optional leading icon. */
export function ModernButton({
  p,
  label,
  icon,
  onClick,
  primary = false,
  danger = false,
  disabled = false,
  compact = false,
}: {
  p: ModernPalette;
  label: string;
  icon?: ReactNode;
  onClick?: () => void;
  primary?: boolean;
  danger?: boolean;
  disabled?: boolean;
  compact?: boolean;
}) {
  const bg = danger ? p.red : primary ? p.primary : p.surface;
  const fg = danger ? '#FFFFFF' : primary ? p.onPrimary : p.ink;
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      style={{
        height: compact ? 32 : 38,
        padding: compact ? '0 12px' : '0 16px',
        borderRadius: 12,
        background: bg,
        color: fg,
        border: `1px solid ${primary || danger ? bg : p.border}`,
        fontSize: compact ? 12.5 : 13.5,
        fontWeight: 600,
        cursor: disabled ? 'not-allowed' : 'pointer',
        opacity: disabled ? 0.45 : 1,
        whiteSpace: 'nowrap',
        display: 'inline-flex',
        alignItems: 'center',
        gap: 7,
      }}
    >
      {icon}
      <span>{label}</span>
    </button>
  );
}
