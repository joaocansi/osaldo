import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { ClassicPalette } from '@saldo/design-tokens';

export interface ClassicChipOption {
  value: string;
  label: string;
  badge?: string;
}

/** Sharp selectable chip grid used for filters, accounts/cards, and categories in Classic Mobile. */
export function ClassicChipGroup({
  p,
  label,
  value,
  options,
  onChange,
}: {
  p: ClassicPalette;
  label?: string;
  value: string;
  options: ClassicChipOption[];
  onChange: (next: string) => void;
}) {
  return (
    <View style={styles.wrap}>
      {label ? <Text style={[styles.label, { color: p.muted }]}>{label}</Text> : null}
      <View style={styles.grid}>
        {options.map((opt) => {
          const active = opt.value === value;
          return (
            <Pressable
              key={opt.value}
              onPress={() => onChange(opt.value)}
              style={[
                styles.chip,
                {
                  backgroundColor: active ? p.accentBg : p.rowOdd,
                  borderColor: active ? p.accentBg : p.border,
                },
              ]}
            >
              <Text style={[styles.chipText, { color: active ? p.accentInk : p.ink }]}>
                {opt.label}
              </Text>
              {opt.badge ? (
                <Text style={[styles.badge, { color: active ? p.accentInk : p.blue }]}>
                  {opt.badge}
                </Text>
              ) : null}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 5 },
  label: { fontSize: 11, fontWeight: '700', textTransform: 'uppercase' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: {
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 3,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  chipText: { fontSize: 12, fontWeight: '600' },
  badge: { fontSize: 10, fontWeight: '700' },
});
