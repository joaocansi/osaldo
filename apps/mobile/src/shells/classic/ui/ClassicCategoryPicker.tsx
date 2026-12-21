import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Check, ChevronDown, ChevronUp } from 'lucide-react-native';
import { FINANCE_CATEGORIES } from '@saldo/core';
import type { ClassicPalette } from '@saldo/design-tokens';
import { ClassicCategoryIcon } from './ClassicIcons';

/**
 * Clean accounting Category Selector for Ledger Classic Mobile:
 * Hairline select trigger showing neutral vector icon + category name,
 * expanding into a structured 2-column icon list.
 */
export function ClassicCategoryPicker({
  p,
  label = 'Categoria',
  value,
  onChange,
}: {
  p: ClassicPalette;
  label?: string;
  value: string;
  onChange: (category: string) => void;
}) {
  const [open, setOpen] = useState(false);

  return (
    <View style={styles.wrap}>
      <Text style={[styles.label, { color: p.muted }]}>{label.toUpperCase()}</Text>
      <Pressable
        onPress={() => setOpen((v) => !v)}
        style={[
          styles.trigger,
          { backgroundColor: p.bg, borderColor: open ? p.accentBg : p.border },
        ]}
      >
        <ClassicCategoryIcon category={value} size={14} color={p.ink} />
        <Text style={[styles.triggerText, { color: p.ink }]}>{value}</Text>
        {open ? <ChevronUp size={14} color={p.muted} /> : <ChevronDown size={14} color={p.muted} />}
      </Pressable>

      {open ? (
        <View style={[styles.gridBox, { backgroundColor: p.rowOdd, borderColor: p.border }]}>
          {FINANCE_CATEGORIES.map((cat) => {
            const active = value === cat;
            return (
              <Pressable
                key={cat}
                onPress={() => {
                  onChange(cat);
                  setOpen(false);
                }}
                style={[
                  styles.cell,
                  {
                    backgroundColor: active ? p.accentBg : p.bg,
                    borderColor: active ? p.accentBg : p.border,
                  },
                ]}
              >
                <ClassicCategoryIcon
                  category={cat}
                  size={13}
                  color={active ? p.accentInk : p.muted}
                />
                <Text
                  numberOfLines={1}
                  style={{
                    flex: 1,
                    fontSize: 12,
                    fontWeight: active ? '800' : '600',
                    color: active ? p.accentInk : p.ink,
                  }}
                >
                  {cat}
                </Text>
                {active ? <Check size={13} color={p.accentInk} /> : null}
              </Pressable>
            );
          })}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 5 },
  label: { fontSize: 10.5, fontWeight: '800', letterSpacing: 0.4 },
  trigger: {
    height: 38,
    paddingHorizontal: 10,
    borderRadius: 3,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  triggerText: { flex: 1, fontSize: 13, fontWeight: '700' },
  gridBox: {
    borderWidth: 1,
    borderRadius: 3,
    padding: 6,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 5,
  },
  cell: {
    width: '48.8%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 8,
    paddingVertical: 7,
    borderRadius: 3,
    borderWidth: 1,
  },
});
