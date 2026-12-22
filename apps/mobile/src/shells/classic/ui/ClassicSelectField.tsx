import { useState, type ReactNode } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Check, ChevronDown, X } from 'lucide-react-native';
import type { ClassicPalette } from '@saldo/design-tokens';
import { triggerSelectionHaptic } from '../../../adapters/mobile-haptics';

export interface ClassicSelectOption {
  value: string;
  label: string;
  group?: string;
  badge?: string;
  badgeHighlight?: boolean;
  icon?: ReactNode;
}

/**
 * Dedicated Material Dialog Picker for Ledger Classic Mobile:
 * never renders inline below the input — opens a full-width centered dialog with
 * grouped sections, 48dp touch rows, Material ripple, and Back button dismissal.
 */
export function ClassicSelectField({
  p,
  label,
  value,
  options,
  placeholder = 'Selecionar...',
  emptyMessage = 'Nenhuma opção disponível.',
  onChange,
}: {
  p: ClassicPalette;
  label: string;
  value: string;
  options: ClassicSelectOption[];
  placeholder?: string;
  emptyMessage?: string;
  onChange: (next: string) => void;
}) {
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useState(false);
  const selected = options.find((o) => o.value === value);
  const ripple = { color: p.dark ? 'rgba(255,255,255,0.14)' : 'rgba(0,0,0,0.08)' };

  const grouped: Array<{ group: string | null; items: ClassicSelectOption[] }> = [];
  for (const opt of options) {
    const g = opt.group ?? null;
    const existing = grouped.find((x) => x.group === g);
    if (existing) existing.items.push(opt);
    else grouped.push({ group: g, items: [opt] });
  }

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
        {selected?.icon ? <View style={styles.iconWrap}>{selected.icon}</View> : null}
        <Text numberOfLines={1} style={[styles.triggerText, { color: selected ? p.ink : p.muted }]}>
          {selected ? selected.label : placeholder}
        </Text>
        {selected?.badge ? (
          <View
            style={[
              styles.badge,
              {
                backgroundColor: selected.badgeHighlight ? `${p.blue}1A` : p.head,
                borderColor: selected.badgeHighlight ? `${p.blue}55` : p.border,
              },
            ]}
          >
            <Text style={{ fontSize: 10, fontWeight: '700', color: selected.badgeHighlight ? p.blue : p.muted }}>
              {selected.badge}
            </Text>
          </View>
        ) : null}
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
            <ScrollView style={styles.list} showsVerticalScrollIndicator={false}>
              {options.length === 0 ? (
                <Text style={[styles.empty, { color: p.muted }]}>{emptyMessage}</Text>
              ) : (
                grouped.map((sec, sIdx) => (
                  <View key={sec.group ?? `g-${sIdx}`}>
                    {sec.group ? (
                      <View style={[styles.groupHead, { backgroundColor: p.head, borderBottomColor: p.grid }]}>
                        <Text style={[styles.groupTitle, { color: p.muted }]}>{sec.group.toUpperCase()}</Text>
                      </View>
                    ) : null}
                    {sec.items.map((opt) => {
                      const active = opt.value === value;
                      return (
                        <Pressable
                          key={opt.value}
                          android_ripple={ripple}
                          onPress={() => {
                            triggerSelectionHaptic();
                            onChange(opt.value);
                            setOpen(false);
                          }}
                          style={({ pressed }) => [
                            styles.optionRow,
                            {
                              backgroundColor: active ? `${p.accentBg}18` : 'transparent',
                              borderBottomColor: p.grid,
                              opacity: pressed ? 0.75 : 1,
                            },
                          ]}
                        >
                          {opt.icon ? <View style={styles.iconWrap}>{opt.icon}</View> : null}
                          <Text
                            numberOfLines={1}
                            style={{
                              flex: 1,
                              fontSize: 13.5,
                              fontWeight: active ? '800' : '600',
                              color: active ? p.accentBg : p.ink,
                            }}
                          >
                            {opt.label}
                          </Text>
                          {opt.badge ? (
                            <View
                              style={[
                                styles.badge,
                                {
                                  backgroundColor: opt.badgeHighlight ? `${p.blue}1A` : p.head,
                                  borderColor: opt.badgeHighlight ? `${p.blue}55` : p.border,
                                },
                              ]}
                            >
                              <Text style={{ fontSize: 10, fontWeight: '700', color: opt.badgeHighlight ? p.blue : p.muted }}>
                                {opt.badge}
                              </Text>
                            </View>
                          ) : null}
                          {active ? <Check size={16} color={p.accentBg} strokeWidth={2.5} /> : null}
                        </Pressable>
                      );
                    })}
                  </View>
                ))
              )}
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
    gap: 7,
    overflow: 'hidden',
  },
  iconWrap: { alignItems: 'center', justifyContent: 'center' },
  triggerText: { flex: 1, fontSize: 13, fontWeight: '600' },
  badge: { paddingHorizontal: 6, paddingVertical: 1.5, borderRadius: 2, borderWidth: 1 },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.58)', justifyContent: 'center', alignItems: 'center', paddingHorizontal: 16 },
  dialog: { width: '100%', maxWidth: 380, maxHeight: '78%', borderRadius: 4, borderWidth: 1, overflow: 'hidden', elevation: 8 },
  dialogHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 11, borderBottomWidth: 1 },
  list: { maxHeight: 420 },
  groupHead: { paddingHorizontal: 12, paddingVertical: 6, borderBottomWidth: 1 },
  groupTitle: { fontSize: 10, fontWeight: '800', letterSpacing: 0.4 },
  optionRow: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  empty: { padding: 16, fontSize: 12.5, textAlign: 'center' },
});
