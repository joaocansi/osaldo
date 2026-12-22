import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Check, ChevronDown, X } from 'lucide-react-native';
import { FINANCE_CATEGORIES } from '@saldo/core';
import type { ModernPalette } from '@saldo/design-tokens';
import { triggerSelectionHaptic } from '../../../adapters/mobile-haptics';
import { ModernCategoryIcon } from './ModernCategoryIcons';

/**
 * Native-style Bottom Sheet Category Picker for Modern Mobile:
 * opens a dedicated bottom sheet with comfortable 2-column icon tiles (never inline!).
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
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useState(false);
  const ripple = { color: p.dark ? 'rgba(255,255,255,0.14)' : 'rgba(0,0,0,0.08)' };

  return (
    <View style={styles.wrap}>
      <Text style={[styles.label, { color: p.muted }]}>{label}</Text>
      <Pressable
        android_ripple={ripple}
        onPress={() => {
          triggerSelectionHaptic();
          setOpen(true);
        }}
        style={({ pressed }) => [
          styles.trigger,
          { backgroundColor: p.surfaceAlt, borderColor: p.border, opacity: pressed ? 0.78 : 1 },
        ]}
      >
        <View style={[styles.iconBadge, { backgroundColor: p.surface }]}>
          <ModernCategoryIcon category={value} size={16} color={p.ink} />
        </View>
        <Text style={[styles.triggerText, { color: p.ink }]}>{value}</Text>
        <ChevronDown size={15} color={p.muted} />
      </Pressable>

      <Modal visible={open} transparent statusBarTranslucent animationType="slide" onRequestClose={() => setOpen(false)}>
        <View style={styles.backdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setOpen(false)} />
          <View
            style={[
              styles.sheet,
              {
                backgroundColor: p.surface,
                borderColor: p.border,
                paddingBottom: Math.max(18, insets.bottom + 12),
              },
            ]}
          >
            <View style={styles.handleWrap}>
              <View style={[styles.handle, { backgroundColor: p.border }]} />
            </View>
            <View style={styles.sheetHeader}>
              <Text style={{ fontSize: 16, fontWeight: '800', color: p.ink }}>{label}</Text>
              <Pressable onPress={() => setOpen(false)} style={[styles.closeBtn, { backgroundColor: p.surfaceAlt }]}>
                <X size={16} color={p.muted} />
              </Pressable>
            </View>
            <ScrollView showsVerticalScrollIndicator={false}>
              <View style={styles.grid}>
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
                        styles.tile,
                        {
                          backgroundColor: active ? p.primary : p.surfaceAlt,
                          borderColor: active ? p.primary : p.border,
                          opacity: pressed ? 0.8 : 1,
                        },
                      ]}
                    >
                      <View
                        style={[
                          styles.tileIcon,
                          { backgroundColor: active ? 'rgba(255,255,255,0.16)' : p.surface },
                        ]}
                      >
                        <ModernCategoryIcon
                          category={cat}
                          size={16}
                          color={active ? p.onPrimary : p.muted}
                        />
                      </View>
                      <Text
                        numberOfLines={1}
                        style={{
                          flex: 1,
                          fontSize: 13.5,
                          fontWeight: active ? '800' : '600',
                          color: active ? p.onPrimary : p.ink,
                        }}
                      >
                        {cat}
                      </Text>
                      {active ? <Check size={15} color={p.onPrimary} strokeWidth={2.5} /> : null}
                    </Pressable>
                  );
                })}
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 6 },
  label: { fontSize: 12, fontWeight: '600' },
  trigger: {
    height: 46,
    paddingHorizontal: 10,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    overflow: 'hidden',
  },
  iconBadge: { width: 30, height: 30, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  triggerText: { flex: 1, fontSize: 13.5, fontWeight: '700' },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.62)', justifyContent: 'flex-end', alignItems: 'center' },
  sheet: {
    width: '100%',
    maxWidth: 420,
    maxHeight: '72%',
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    borderWidth: 1,
    borderBottomWidth: 0,
    paddingHorizontal: 18,
    paddingTop: 10,
    gap: 12,
  },
  handleWrap: { alignItems: 'center', paddingBottom: 2 },
  handle: { width: 38, height: 4, borderRadius: 2 },
  sheetHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  closeBtn: { width: 32, height: 32, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingBottom: 6 },
  tile: {
    width: '48.6%',
    minHeight: 50,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    paddingHorizontal: 10,
    paddingVertical: 9,
    borderRadius: 12,
    borderWidth: 1,
    overflow: 'hidden',
  },
  tileIcon: { width: 30, height: 30, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
});
