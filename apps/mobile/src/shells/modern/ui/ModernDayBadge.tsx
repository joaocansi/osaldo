import { StyleSheet, Text, View } from 'react-native';
import type { ModernPalette } from '@saldo/design-tokens';

/** Square calendar day badge matching Flutter's `SaldoDayBadge`. */
export function ModernDayBadge({ p, day }: { p: ModernPalette; day: number }) {
  return (
    <View style={[styles.badge, { backgroundColor: p.surfaceAlt, borderColor: p.border }]}>
      <Text style={[styles.text, { color: p.ink }]}>{String(day).padStart(2, '0')}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    width: 34,
    height: 34,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: { fontSize: 12.5, fontWeight: '800' },
});
