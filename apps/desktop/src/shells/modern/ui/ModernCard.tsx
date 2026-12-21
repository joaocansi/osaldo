import type { CSSProperties, ReactNode } from 'react';
import type { ModernPalette } from '@saldo/design-tokens';

/** Matte editorial card surface matching Flutter's `SaldoMatteCard`. */
export function ModernCard({
  p,
  children,
  style,
  onClick,
}: {
  p: ModernPalette;
  children: ReactNode;
  style?: CSSProperties;
  onClick?: () => void;
}) {
  return (
    <div
      onClick={onClick}
      style={{
        background: p.surface,
        border: `1px solid ${p.border}`,
        borderRadius: 16,
        padding: 20,
        cursor: onClick ? 'pointer' : undefined,
        ...style,
      }}
    >
      {children}
    </div>
  );
}
