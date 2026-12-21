import { StyleSheet, Text, TextInput, View } from 'react-native';
import { centsToInputDisplay, formatCentsDigitsInput } from '@saldo/core';
import type { ModernPalette } from '@saldo/design-tokens';

/**
 * Strict digits-only live Brazilian BRL currency input for Modern Mobile.
 * Typing `111111` formats live as `1.111,11` and rejects all non-numeric characters.
 */
export function ModernCurrencyInput({
  p,
  label,
  cents,
  onChangeCents,
}: {
  p: ModernPalette;
  label?: string;
  cents: number;
  onChangeCents: (nextCents: number) => void;
}) {
  const display = cents > 0 ? centsToInputDisplay(cents) : '';

  const handleChange = (raw: string) => {
    const { cents: next } = formatCentsDigitsInput(raw);
    onChangeCents(next);
  };

  return (
    <View style={styles.wrap}>
      {label ? <Text style={[styles.label, { color: p.muted }]}>{label}</Text> : null}
      <View style={[styles.box, { backgroundColor: p.surfaceAlt, borderColor: p.border }]}>
        <Text style={[styles.prefix, { color: p.muted }]}>R$</Text>
        <TextInput
          value={display}
          onChangeText={handleChange}
          placeholder="0,00"
          placeholderTextColor={p.muted}
          keyboardType="number-pad"
          style={[styles.input, { color: p.ink }]}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 5 },
  label: { fontSize: 12, fontWeight: '600' },
  box: {
    height: 44,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  prefix: { fontSize: 13.5, fontWeight: '700' },
  input: {
    flex: 1,
    fontSize: 16,
    fontWeight: '800',
    textAlign: 'right',
    paddingVertical: 0,
  },
});
