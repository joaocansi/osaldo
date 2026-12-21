import type { ModernPalette } from '@saldo/design-tokens';

/** Small square calendar day badge matching Flutter's `SaldoDayBadge`. */
export function DayBadge({ p, day }: { p: ModernPalette; day: number }) {
  return (
    <div
      style={{
        width: 34,
        height: 34,
        borderRadius: 10,
        background: p.surfaceAlt,
        border: `1px solid ${p.border}`,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
      }}
    >
      <span style={{ fontSize: 12.5, fontWeight: 700, color: p.ink, fontVariantNumeric: 'tabular-nums' }}>
        {String(day).padStart(2, '0')}
      </span>
    </div>
  );
}
