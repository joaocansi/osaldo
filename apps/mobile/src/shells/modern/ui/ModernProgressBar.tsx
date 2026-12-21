import { StyleSheet, View } from 'react-native';
import type { ModernPalette } from '@saldo/design-tokens';

/** Smooth thin rounded progress bar (single or two-tone) for Modern Mobile. */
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
    <View style={[styles.track, { backgroundColor: p.surfaceAlt }]}>
      <View style={[styles.fill, { width: `${w1}%`, backgroundColor: color }]} />
      {w2 > 0 ? (
        <View style={[styles.fill, { width: `${w2}%`, backgroundColor: secondaryColor ?? `${color}66` }]} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  track: { height: 6, borderRadius: 999, overflow: 'hidden', flexDirection: 'row' },
  fill: { height: '100%' },
});
