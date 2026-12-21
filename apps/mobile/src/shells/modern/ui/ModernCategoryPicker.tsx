import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Check, ChevronDown, ChevronUp } from 'lucide-react-native';
import { FINANCE_CATEGORIES } from '@saldo/core';
import type { ModernPalette } from '@saldo/design-tokens';
import { ModernCategoryIcon } from './ModernCategoryIcons';

/**
 * Clean Category Selector for Modern Mobile:
 * Compact trigger displaying the selected category's neutral vector icon + name,
 * expanding into a tidy 2-column icon tile grid with active checkmark.
 */
export function ModernCategoryPicker({
  p,
  label = 'Categoria',
  value,
  onChange,
}: {
  p: ModernPalette;
  label?: string;
  value: string;
  onChange: (category: string) => void;
}) {
  const [open, setOpen] = useState(false);

  return (
    <View style={styles.wrap}>
      <Text style={[styles.label, { color: p.muted }]}>{label}</Text>
      <Pressable
        onPress={() => setOpen((v) => !v)}
        style={[
          styles.trigger,
          { backgroundColor: p.surfaceAlt, borderColor: open ? p.primary : p.border },
        ]}
      >
        <View style={[styles.iconBadge, { backgroundColor: p.surface }]}>
          <ModernCategoryIcon category={value} size={16} color={p.ink} />
        </View>
        <Text style={[styles.triggerText, { color: p.ink }]}>{value}</Text>
        {open ? <ChevronUp size={16} color={p.muted} /> : <ChevronDown size={16} color={p.muted} />}
      </Pressable>

      {open ? (
        <View style={[styles.gridCard, { backgroundColor: p.surfaceAlt, borderColor: p.border }]}>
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
                  styles.tile,
                  {
                    backgroundColor: active ? p.primary : p.surface,
                    borderColor: active ? p.primary : p.border,
                  },
                ]}
              >
                <View
                  style={[
                    styles.tileIcon,
                    { backgroundColor: active ? 'rgba(255,255,255,0.14)' : p.surfaceAlt },
                  ]}
                >
                  <ModernCategoryIcon
                    category={cat}
                    size={15}
                    color={active ? p.onPrimary : p.muted}
                  />
                </View>
                <Text
                  numberOfLines={1}
                  style={{
                    flex: 1,
                    fontSize: 12.5,
                    fontWeight: active ? '700' : '600',
                    color: active ? p.onPrimary : p.ink,
                  }}
                >
                  {cat}
                </Text>
                {active ? <Check size={14} color={p.onPrimary} /> : null}
              </Pressable>
            );
          })}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 6 },
  label: { fontSize: 12, fontWeight: '600' },
  trigger: {
    height: 44,
    paddingHorizontal: 10,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  iconBadge: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  triggerText: { flex: 1, fontSize: 13.5, fontWeight: '700' },
  gridCard: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 8,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  tile: {
    width: '48.8%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 9,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
  },
  tileIcon: {
    width: 26,
    height: 26,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
