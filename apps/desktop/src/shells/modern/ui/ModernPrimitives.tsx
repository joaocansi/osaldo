import type { CSSProperties, ReactNode } from 'react';
import { addMonthsToKey, formatMonthLabel } from '@saldo/core';
import type { ModernPalette } from '@saldo/design-tokens';

/** Editorial rounded card surface for the Modern Desktop shell. */
export function ModernCard({
  p,
  children,
  style,
}: {
  p: ModernPalette;
  children: ReactNode;
  style?: CSSProperties;
}) {
  return (
    <div
      style={{
        background: p.surface,
        border: `1px solid ${p.border}`,
        borderRadius: 16,
        padding: 20,
        ...style,
      }}
    >
      {children}
    </div>
  );
}

/** Pill or primary button for Modern Desktop toolbars. */
export function ModernButton({
  p,
  label,
  onClick,
  primary = false,
  danger = false,
  disabled = false,
}: {
  p: ModernPalette;
  label: string;
  onClick?: () => void;
  primary?: boolean;
  danger?: boolean;
  disabled?: boolean;
}) {
  const bg = danger ? p.red : primary ? p.primary : p.surface;
  const fg = danger ? '#FFFFFF' : primary ? p.onPrimary : p.ink;
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      style={{
        height: 36,
        padding: '0 14px',
        borderRadius: 12,
        background: bg,
        color: fg,
        border: `1px solid ${primary || danger ? bg : p.border}`,
        fontSize: 13,
        fontWeight: 600,
        cursor: disabled ? 'not-allowed' : 'pointer',
        opacity: disabled ? 0.45 : 1,
        whiteSpace: 'nowrap',
      }}
    >
      {label}
    </button>
  );
}

/** Modern pill month stepper (`‹ Dezembro 2026 ›`). */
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
        height: 36,
        display: 'inline-flex',
        alignItems: 'center',
        gap: 10,
        padding: '0 12px',
        borderRadius: 12,
        background: p.surface,
        border: `1px solid ${p.border}`,
        color: p.ink,
        fontSize: 13,
        fontWeight: 600,
      }}
    >
      <button type="button" onClick={() => onChange(addMonthsToKey(month, -1))} style={{ background: 'none', border: 'none', color: p.muted, cursor: 'pointer', fontSize: 16 }}>
        ‹
      </button>
      <span>{formatMonthLabel(month)}</span>
      <button type="button" onClick={() => onChange(addMonthsToKey(month, 1))} style={{ background: 'none', border: 'none', color: p.muted, cursor: 'pointer', fontSize: 16 }}>
        ›
      </button>
    </div>
  );
}
