import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Check, ChevronDown, ChevronUp } from 'lucide-react-native';
import type { ClassicPalette } from '@saldo/design-tokens';

export interface ClassicSelectOption {
  value: string;
  label: string;
  group?: string;
  badge?: string;
  badgeHighlight?: boolean;
  icon?: ReactNode;
}

/**
 * Sharp accounting Select field for Ledger Classic Mobile matching Desktop's `LedgerSelectField`:
 * supports grouped sections (e.g. Contas vs Cartões), icons, type badges, and empty-state placeholder.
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
  const [open, setOpen] = useState(false);
  const selected = options.find((o) => o.value === value);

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
        onPress={() => setOpen((v) => !v)}
        style={[
          styles.trigger,
          { backgroundColor: p.bg, borderColor: open ? p.accentBg : p.border },
        ]}
      >
        {selected?.icon ? <View style={styles.iconWrap}>{selected.icon}</View> : null}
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
                backgroundColor: selected.badgeHighlight ? `${p.blue}1A` : p.head,
                borderColor: selected.badgeHighlight ? `${p.blue}55` : p.border,
              },
            ]}
          >
            <Text
              style={{
                fontSize: 10,
                fontWeight: '700',
                color: selected.badgeHighlight ? p.blue : p.muted,
              }}
            >
              {selected.badge}
            </Text>
          </View>
        ) : null}
        {open ? <ChevronUp size={14} color={p.muted} /> : <ChevronDown size={14} color={p.muted} />}
      </Pressable>

      {open ? (
        <View style={[styles.dropdown, { backgroundColor: p.bg, borderColor: p.border }]}>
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
                      onPress={() => {
                        onChange(opt.value);
                        setOpen(false);
                      }}
                      style={[
                        styles.optionRow,
                        {
                          backgroundColor: active ? `${p.accentBg}18` : 'transparent',
                          borderBottomColor: p.grid,
                        },
                      ]}
                    >
                      {opt.icon ? <View style={styles.iconWrap}>{opt.icon}</View> : null}
                      <Text
                        numberOfLines={1}
                        style={{
                          flex: 1,
                          fontSize: 12.5,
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
                          <Text
                            style={{
                              fontSize: 10,
                              fontWeight: '700',
                              color: opt.badgeHighlight ? p.blue : p.muted,
                            }}
                          >
                            {opt.badge}
                          </Text>
                        </View>
                      ) : null}
                      {active ? <Check size={14} color={p.accentBg} /> : null}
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
  wrap: { gap: 5 },
  label: { fontSize: 10.5, fontWeight: '800', letterSpacing: 0.4 },
  trigger: {
    height: 38,
    paddingHorizontal: 10,
    borderRadius: 3,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  iconWrap: { alignItems: 'center', justifyContent: 'center' },
  triggerText: { flex: 1, fontSize: 13, fontWeight: '600' },
  badge: {
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 2,
    borderWidth: 1,
  },
  dropdown: {
    borderWidth: 1,
    borderRadius: 3,
    overflow: 'hidden',
  },
  groupHead: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderBottomWidth: 1,
  },
  groupTitle: { fontSize: 9.5, fontWeight: '800', letterSpacing: 0.4 },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 9,
    borderBottomWidth: 1,
  },
  empty: { padding: 12, fontSize: 12 },
});
