import type { ModernPalette } from '@saldo/design-tokens';

/** Smooth thin progress bar (single or two-tone for credit cards and X-Ray). */
export function ModernProgressBar({
  p,
  ratio,
  secondaryRatio = 0,
  color,
  secondaryColor,
}: {
  p: ModernPalette;
  ratio: number;
  secondaryRatio?: number;
  color: string;
  secondaryColor?: string;
}) {
  const w1 = Math.min(100, Math.max(0, ratio * 100));
  const w2 = Math.min(100 - w1, Math.max(0, secondaryRatio * 100));
  return (
    <div style={{ height: 6, borderRadius: 999, background: p.surfaceAlt, overflow: 'hidden', display: 'flex' }}>
      <div style={{ width: `${w1}%`, height: '100%', background: color, transition: 'width 200ms ease' }} />
      {w2 > 0 && <div style={{ width: `${w2}%`, height: '100%', background: secondaryColor ?? `${color}66` }} />}
    </div>
  );
}
