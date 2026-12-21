import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Check, ChevronDown, ChevronUp } from 'lucide-react-native';
import type { ModernPalette } from '@saldo/design-tokens';

export interface ModernSelectOption {
  value: string;
  label: string;
  group?: string;
  badge?: string;
  badgeHighlight?: boolean;
  icon?: ReactNode;
}

/**
 * Clean dropdown Select field for Modern Mobile matching Flutter's `AppSelectField`:
 * supports grouped sections (Contas vs Cartões), icons, type badges, and empty-state guidance.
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
  const [open, setOpen] = useState(false);
  const selected = options.find((o) => o.value === value);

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
        onPress={() => setOpen((v) => !v)}
        style={[
          styles.trigger,
          { backgroundColor: p.surfaceAlt, borderColor: open ? p.primary : p.border },
        ]}
      >
        {selected?.icon ? (
          <View style={[styles.iconBadge, { backgroundColor: p.surface }]}>{selected.icon}</View>
        ) : null}
        <Text
          numberOfLines={1}
          style={[styles.triggerText, { color: selected ? p.ink : p.muted }]}
        >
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
            <Text
              style={{
                fontSize: 10.5,
                fontWeight: '700',
                color: selected.badgeHighlight ? p.blue : p.muted,
              }}
            >
              {selected.badge}
            </Text>
          </View>
        ) : null}
        {open ? <ChevronUp size={15} color={p.muted} /> : <ChevronDown size={15} color={p.muted} />}
      </Pressable>

      {open ? (
        <View style={[styles.dropdown, { backgroundColor: p.surfaceAlt, borderColor: p.border }]}>
          {options.length === 0 ? (
            <Text style={[styles.empty, { color: p.muted }]}>{emptyMessage}</Text>
          ) : (
            grouped.map((sec, sIdx) => (
              <View key={sec.group ?? `g-${sIdx}`}>
                {sec.group ? (
                  <View style={[styles.groupHead, { borderBottomColor: p.border }]}>
                    <Text style={[styles.groupTitle, { color: p.muted }]}>{sec.group.toUpperCase()}</Text>
                  </View>
                ) : null}
                {sec.items.map((opt) => {
                  const active = opt.value === value;
                  return (
                    <Pressable
                      key={opt.value}
                      onPress={() => {
                        onChange(opt.value);
                        setOpen(false);
                      }}
                      style={[
                        styles.optionRow,
                        {
                          backgroundColor: active ? p.surface : 'transparent',
                          borderBottomColor: p.border,
                        },
                      ]}
                    >
                      {opt.icon ? (
                        <View style={[styles.iconBadgeSm, { backgroundColor: p.surface }]}>{opt.icon}</View>
                      ) : null}
                      <Text
                        numberOfLines={1}
                        style={{
                          flex: 1,
                          fontSize: 13,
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
                          <Text
                            style={{
                              fontSize: 10.5,
                              fontWeight: '700',
                              color: opt.badgeHighlight ? p.blue : p.muted,
                            }}
                          >
                            {opt.badge}
                          </Text>
                        </View>
                      ) : null}
                      {active ? <Check size={15} color={p.ink} /> : null}
                    </Pressable>
                  );
                })}
              </View>
            ))
          )}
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
    gap: 8,
  },
  iconBadge: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBadgeSm: {
    width: 24,
    height: 24,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },
  triggerText: { flex: 1, fontSize: 13.5, fontWeight: '700' },
  badge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 99,
    borderWidth: 1,
  },
  dropdown: {
    borderRadius: 14,
    borderWidth: 1,
    overflow: 'hidden',
  },
  groupHead: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderBottomWidth: 1,
  },
  groupTitle: { fontSize: 10, fontWeight: '800', letterSpacing: 0.5 },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  empty: { padding: 12, fontSize: 12.5 },
});
