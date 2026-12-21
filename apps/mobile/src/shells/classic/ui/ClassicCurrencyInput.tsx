import { StyleSheet, Text, TextInput, View } from 'react-native';
import { centsToInputDisplay, formatCentsDigitsInput } from '@saldo/core';
import type { ClassicPalette } from '@saldo/design-tokens';

/**
 * Strict digits-only live Brazilian BRL currency input for Ledger Classic Mobile.
 * Typing `111111` formats live as `1.111,11` and rejects all non-numeric characters.
 */
export function ClassicCurrencyInput({
  p,
  label,
  cents,
  onChangeCents,
}: {
  p: ClassicPalette;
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
      <View style={[styles.box, { backgroundColor: p.bg, borderColor: p.border }]}>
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
  wrap: { gap: 4 },
  label: { fontSize: 11, fontWeight: '700', textTransform: 'uppercase' },
  box: {
    height: 38,
    paddingHorizontal: 10,
    borderWidth: 1,
    borderRadius: 3,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  prefix: { fontSize: 12.5, fontWeight: '700' },
  input: {
    flex: 1,
    fontSize: 14,
    fontWeight: '700',
    textAlign: 'right',
    paddingVertical: 0,
  },
});
