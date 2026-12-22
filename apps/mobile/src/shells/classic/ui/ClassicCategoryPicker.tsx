import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Check, ChevronDown, X } from 'lucide-react-native';
import { FINANCE_CATEGORIES } from '@saldo/core';
import type { ClassicPalette } from '@saldo/design-tokens';
import { triggerSelectionHaptic } from '../../../adapters/mobile-haptics';
import { ClassicCategoryIcon } from './ClassicIcons';

/**
 * Dedicated Material Dialog Category Picker for Ledger Classic Mobile:
 * opens a centered accounting dialog with 2-column icon tiles (never expands inline!).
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
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useState(false);
  const ripple = { color: p.dark ? 'rgba(255,255,255,0.14)' : 'rgba(0,0,0,0.08)' };

  return (
    <View style={styles.wrap}>
      <Text style={[styles.label, { color: p.muted }]}>{label.toUpperCase()}</Text>
      <Pressable
        android_ripple={ripple}
        onPress={() => {
          triggerSelectionHaptic();
          setOpen(true);
        }}
        style={({ pressed }) => [
          styles.trigger,
          { backgroundColor: p.bg, borderColor: p.border, opacity: pressed ? 0.78 : 1 },
        ]}
      >
        <ClassicCategoryIcon category={value} size={14} color={p.ink} />
        <Text style={[styles.triggerText, { color: p.ink }]}>{value}</Text>
        <ChevronDown size={14} color={p.muted} />
      </Pressable>

      <Modal visible={open} transparent statusBarTranslucent animationType="none" onRequestClose={() => setOpen(false)}>
        <View
          style={[
            styles.backdrop,
            {
              paddingTop: Math.max(20, insets.top + 12),
              paddingBottom: Math.max(20, insets.bottom + 12),
            },
          ]}
        >
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setOpen(false)} />
          <View style={[styles.dialog, { backgroundColor: p.bg, borderColor: p.border }]}>
            <View style={[styles.dialogHead, { backgroundColor: p.head, borderBottomColor: p.border }]}>
              <Text style={{ fontSize: 12, fontWeight: '800', color: p.ink }}>{label.toUpperCase()}</Text>
              <Pressable onPress={() => setOpen(false)} style={{ padding: 4 }}>
                <X size={15} color={p.muted} />
              </Pressable>
            </View>
            <ScrollView contentContainerStyle={styles.grid} showsVerticalScrollIndicator={false}>
              {FINANCE_CATEGORIES.map((cat) => {
                const active = value === cat;
                return (
                  <Pressable
                    key={cat}
                    android_ripple={ripple}
                    onPress={() => {
                      triggerSelectionHaptic();
                      onChange(cat);
                      setOpen(false);
                    }}
                    style={({ pressed }) => [
                      styles.cell,
                      {
                        backgroundColor: active ? p.accentBg : p.rowOdd,
                        borderColor: active ? p.accentBg : p.border,
                        opacity: pressed ? 0.78 : 1,
                      },
                    ]}
                  >
                    <ClassicCategoryIcon category={cat} size={15} color={active ? p.accentInk : p.muted} />
                    <Text
                      numberOfLines={1}
                      style={{
                        flex: 1,
                        fontSize: 13,
                        fontWeight: active ? '800' : '600',
                        color: active ? p.accentInk : p.ink,
                      }}
                    >
                      {cat}
                    </Text>
                    {active ? <Check size={14} color={p.accentInk} strokeWidth={2.5} /> : null}
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 5 },
  label: { fontSize: 10.5, fontWeight: '800', letterSpacing: 0.4 },
  trigger: {
    height: 40,
    paddingHorizontal: 10,
    borderRadius: 3,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    overflow: 'hidden',
  },
  triggerText: { flex: 1, fontSize: 13, fontWeight: '700' },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.58)', justifyContent: 'center', alignItems: 'center', paddingHorizontal: 16 },
  dialog: { width: '100%', maxWidth: 380, maxHeight: '75%', borderRadius: 4, borderWidth: 1, overflow: 'hidden', elevation: 8 },
  dialogHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 11, borderBottomWidth: 1 },
  grid: { padding: 10, flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  cell: {
    width: '48.6%',
    minHeight: 46,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 9,
    borderRadius: 3,
    borderWidth: 1,
    overflow: 'hidden',
  },
});
