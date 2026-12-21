import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Defs, Line, LinearGradient, Path, Stop } from 'react-native-svg';
import type { ModernPalette } from '@saldo/design-tokens';

/** Smooth SVG area/line chart replicating Desktop Modern `Evolução do caixa (Projeção 3m)`. */
export function ModernCashEvolutionChart({
  p,
  values,
  labels,
}: {
  p: ModernPalette;
  values: number[];
  labels: string[];
}) {
  const minVal = Math.min(0, ...values);
  const maxVal = Math.max(100, ...values);
  const span = Math.max(1, maxVal - minVal);
  const width = 320;
  const height = 118;
  const padX = 12;
  const padY = 16;

  const pts = values.map((v, i) => {
    const x =
      values.length <= 1
        ? width / 2
        : padX + (i / (values.length - 1)) * (width - padX * 2);
    const y = padY + (1 - (v - minVal) / span) * (height - padY * 2);
    return { x, y };
  });

  const linePath = pts.map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x} ${pt.y}`).join(' ');
  const firstX = pts[0]?.x ?? padX;
  const lastX = pts[pts.length - 1]?.x ?? width - padX;
  const areaPath = `${linePath} L ${lastX} ${height} L ${firstX} ${height} Z`;
  const strokeColor = (values[values.length - 1] ?? 0) >= 0 ? p.ink : p.red;

  return (
    <View style={styles.wrap}>
      <Svg width="100%" height={124} viewBox={`0 0 ${width} ${height}`}>
        <Defs>
          <LinearGradient id="mobCashAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor={strokeColor} stopOpacity="0.24" />
            <Stop offset="100%" stopColor={strokeColor} stopOpacity="0.02" />
          </LinearGradient>
        </Defs>
        {[0.25, 0.5, 0.75].map((f) => (
          <Line
            key={f}
            x1={0}
            x2={width}
            y1={height * f}
            y2={height * f}
            stroke={p.border}
            strokeDasharray="3 4"
            strokeWidth={1}
          />
        ))}
        {pts.length > 0 ? <Path d={areaPath} fill="url(#mobCashAreaGrad)" /> : null}
        {pts.length > 0 ? (
          <Path
            d={linePath}
            fill="none"
            stroke={strokeColor}
            strokeWidth={2.4}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ) : null}
        {pts.map((pt, idx) => (
          <Circle
            key={idx}
            cx={pt.x}
            cy={pt.y}
            r={4.2}
            fill={p.surface}
            stroke={strokeColor}
            strokeWidth={2.4}
          />
        ))}
      </Svg>
      <View style={styles.axisRow}>
        {labels.map((l, i) => (
          <Text key={`${l}-${i}`} style={[styles.axisLabel, { color: p.muted }]}>
            {l}
          </Text>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 6 },
  axisRow: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 4 },
  axisLabel: { fontSize: 11, fontWeight: '600' },
});
