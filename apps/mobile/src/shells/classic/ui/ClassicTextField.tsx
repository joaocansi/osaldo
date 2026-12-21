import { StyleSheet, Text, TextInput, View } from 'react-native';
import type { ClassicPalette } from '@saldo/design-tokens';

/** Crisp bordered text input with optional digits-only filtering for Ledger Classic Mobile. */
export function ClassicTextField({
  p,
  label,
  value,
  onChangeText,
  placeholder,
  digitsOnly = false,
  maxLength,
  secureTextEntry = false,
}: {
  p: ClassicPalette;
  label?: string;
  value: string;
  onChangeText: (next: string) => void;
  placeholder?: string;
  digitsOnly?: boolean;
  maxLength?: number;
  secureTextEntry?: boolean;
}) {
  const handleChange = (raw: string) => {
    const cleaned = digitsOnly ? raw.replace(/\D/g, '') : raw;
    onChangeText(maxLength ? cleaned.slice(0, maxLength) : cleaned);
  };

  return (
    <View style={styles.wrap}>
      {label ? <Text style={[styles.label, { color: p.muted }]}>{label}</Text> : null}
      <TextInput
        value={value}
        onChangeText={handleChange}
        placeholder={placeholder}
        placeholderTextColor={p.muted}
        keyboardType={digitsOnly ? 'number-pad' : 'default'}
        maxLength={maxLength}
        secureTextEntry={secureTextEntry}
        style={[
          styles.input,
          {
            backgroundColor: p.bg,
            borderColor: p.border,
            color: p.ink,
          },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 4 },
  label: { fontSize: 11, fontWeight: '700', textTransform: 'uppercase' },
  input: {
    height: 38,
    paddingHorizontal: 10,
    borderWidth: 1,
    borderRadius: 3,
    fontSize: 13.5,
  },
});
