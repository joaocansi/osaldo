import { Pressable, StyleSheet, Text, View } from 'react-native';
import { addMonthsToKey, formatMonthLabel } from '@saldo/core';
import type { ModernPalette } from '@saldo/design-tokens';

/** Pill month stepper (`‹ Dezembro 2026 ›`) for Modern Mobile. */
export function ModernMonthStepper({
  p,
  month,
  onChange,
}: {
  p: ModernPalette;
  month: string;
  onChange: (nextMonth: string) => void;
}) {
  return (
    <View style={[styles.pill, { backgroundColor: p.surface, borderColor: p.border }]}>
      <Pressable onPress={() => onChange(addMonthsToKey(month, -1))} style={styles.btn}>
        <Text style={[styles.arrow, { color: p.muted }]}>‹</Text>
      </Pressable>
      <Text style={[styles.label, { color: p.ink }]}>{formatMonthLabel(month)}</Text>
      <Pressable onPress={() => onChange(addMonthsToKey(month, 1))} style={styles.btn}>
        <Text style={[styles.arrow, { color: p.muted }]}>›</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    height: 38,
    paddingHorizontal: 6,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  btn: { width: 28, height: 28, alignItems: 'center', justifyContent: 'center' },
  arrow: { fontSize: 18, fontWeight: '700' },
  label: { fontSize: 13, fontWeight: '700', paddingHorizontal: 4 },
});
