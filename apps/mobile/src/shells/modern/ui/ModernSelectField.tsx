import { useState, type ReactNode } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Check, ChevronDown, X } from 'lucide-react-native';
import type { ModernPalette } from '@saldo/design-tokens';
import { triggerSelectionHaptic } from '../../../adapters/mobile-haptics';

export interface ModernSelectOption {
  value: string;
  label: string;
  group?: string;
  badge?: string;
  badgeHighlight?: boolean;
  icon?: ReactNode;
}

/**
 * Native-style Modal Bottom Sheet Select for Modern Mobile:
 * never expands inline inside forms — opens a dedicated bottom sheet with backdrop,
 * drag handle, safe-area inset, grouped sections, icons, badges, and 48dp touch rows.
 */
export function ModernSelectField({
  p,
  label,
  value,
  options,
  placeholder = 'Selecionar...',
  emptyMessage = 'Nenhuma opção disponível.',
  onChange,
}: {
  p: ModernPalette;
  label: string;
  value: string;
  options: ModernSelectOption[];
  placeholder?: string;
  emptyMessage?: string;
  onChange: (next: string) => void;
}) {
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useState(false);
  const selected = options.find((o) => o.value === value);
  const ripple = { color: p.dark ? 'rgba(255,255,255,0.14)' : 'rgba(0,0,0,0.08)' };

  const grouped: Array<{ group: string | null; items: ModernSelectOption[] }> = [];
  for (const opt of options) {
    const g = opt.group ?? null;
    const existing = grouped.find((x) => x.group === g);
    if (existing) existing.items.push(opt);
    else grouped.push({ group: g, items: [opt] });
  }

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
        {selected?.icon ? (
          <View style={[styles.iconBadge, { backgroundColor: p.surface }]}>{selected.icon}</View>
        ) : null}
        <Text numberOfLines={1} style={[styles.triggerText, { color: selected ? p.ink : p.muted }]}>
          {selected ? selected.label : placeholder}
        </Text>
        {selected?.badge ? (
          <View
            style={[
              styles.badge,
              {
                backgroundColor: selected.badgeHighlight ? `${p.blue}1C` : p.surface,
                borderColor: selected.badgeHighlight ? `${p.blue}44` : p.border,
              },
            ]}
          >
            <Text style={{ fontSize: 10.5, fontWeight: '700', color: selected.badgeHighlight ? p.blue : p.muted }}>
              {selected.badge}
            </Text>
          </View>
        ) : null}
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
                paddingBottom: Math.max(18, insets.bottom + 10),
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

            <ScrollView style={styles.list} showsVerticalScrollIndicator={false}>
              {options.length === 0 ? (
                <Text style={[styles.empty, { color: p.muted }]}>{emptyMessage}</Text>
              ) : (
                grouped.map((sec, sIdx) => (
                  <View key={sec.group ?? `g-${sIdx}`}>
                    {sec.group ? (
                      <Text style={[styles.groupTitle, { color: p.muted }]}>{sec.group.toUpperCase()}</Text>
                    ) : null}
                    <View style={[styles.groupCard, { backgroundColor: p.surfaceAlt, borderColor: p.border }]}>
                      {sec.items.map((opt, oIdx) => {
                        const active = opt.value === value;
                        const isLast = oIdx === sec.items.length - 1;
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
                              !isLast && { borderBottomWidth: 1, borderBottomColor: p.border },
                              { opacity: pressed ? 0.75 : 1 },
                            ]}
                          >
                            {opt.icon ? (
                              <View style={[styles.iconBadge, { backgroundColor: p.surface }]}>{opt.icon}</View>
                            ) : null}
                            <Text
                              numberOfLines={1}
                              style={{
                                flex: 1,
                                fontSize: 14.5,
                                fontWeight: active ? '800' : '600',
                                color: p.ink,
                              }}
                            >
                              {opt.label}
                            </Text>
                            {opt.badge ? (
                              <View
                                style={[
                                  styles.badge,
                                  {
                                    backgroundColor: opt.badgeHighlight ? `${p.blue}1C` : p.surface,
                                    borderColor: opt.badgeHighlight ? `${p.blue}44` : p.border,
                                  },
                                ]}
                              >
                                <Text style={{ fontSize: 11, fontWeight: '700', color: opt.badgeHighlight ? p.blue : p.muted }}>
                                  {opt.badge}
                                </Text>
                              </View>
                            ) : null}
                            {active ? <Check size={18} color={p.blue} strokeWidth={2.5} /> : null}
                          </Pressable>
                        );
                      })}
                    </View>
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
  wrap: { gap: 6 },
  label: { fontSize: 12, fontWeight: '600' },
  trigger: {
    height: 46,
    paddingHorizontal: 10,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    overflow: 'hidden',
  },
  iconBadge: { width: 30, height: 30, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  triggerText: { flex: 1, fontSize: 13.5, fontWeight: '700' },
  badge: { paddingHorizontal: 8, paddingVertical: 2.5, borderRadius: 99, borderWidth: 1 },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.62)', justifyContent: 'flex-end', alignItems: 'center' },
  sheet: {
    width: '100%',
    maxWidth: 420,
    maxHeight: '76%',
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
  list: { maxHeight: 420 },
  groupTitle: { fontSize: 11, fontWeight: '800', letterSpacing: 0.5, marginTop: 10, marginBottom: 6, paddingHorizontal: 4 },
  groupCard: { borderRadius: 14, borderWidth: 1, overflow: 'hidden', marginBottom: 6 },
  optionRow: {
    minHeight: 50,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  empty: { padding: 18, fontSize: 13, textAlign: 'center' },
});
