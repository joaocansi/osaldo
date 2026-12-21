import { Pressable, StyleSheet, Text, View } from 'react-native';
import { addMonthsToKey, formatMonthLabel } from '@saldo/core';
import type { ClassicPalette } from '@saldo/design-tokens';

/** Sharp month stepper (`‹ Dezembro 2026 ›`) for Ledger Classic Mobile. */
export function ClassicMonthStepper({
  p,
  month,
  onChange,
}: {
  p: ClassicPalette;
  month: string;
  onChange: (nextMonth: string) => void;
}) {
  return (
    <View style={styles.row}>
      <Pressable
        onPress={() => onChange(addMonthsToKey(month, -1))}
        style={[styles.btn, { borderColor: p.border, backgroundColor: p.bg }]}
      >
        <Text style={[styles.arrow, { color: p.ink }]}>‹</Text>
      </Pressable>
      <Text style={[styles.label, { color: p.ink }]}>{formatMonthLabel(month)}</Text>
      <Pressable
        onPress={() => onChange(addMonthsToKey(month, 1))}
        style={[styles.btn, { borderColor: p.border, backgroundColor: p.bg }]}
      >
        <Text style={[styles.arrow, { color: p.ink }]}>›</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  btn: {
    width: 28,
    height: 28,
    borderRadius: 3,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  arrow: { fontSize: 15, fontWeight: '700' },
  label: { fontSize: 12, fontWeight: '700' },
});
