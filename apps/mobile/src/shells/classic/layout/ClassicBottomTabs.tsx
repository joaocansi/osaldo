import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { ClassicPalette } from '@saldo/design-tokens';

export type ClassicMobileTabId = 'ledger' | 'accounts' | 'cards' | 'fixed' | 'more';

const TABS: Array<[ClassicMobileTabId, string]> = [
  ['ledger', 'Razão'],
  ['accounts', 'Contas'],
  ['cards', 'Cartões'],
  ['fixed', 'Fixos'],
  ['more', 'Mais'],
];

/** Utilitarian 5-tab bottom navigation bar for Ledger Classic Mobile. */
export function ClassicBottomTabs({
  p,
  active,
  onSelect,
}: {
  p: ClassicPalette;
  active: ClassicMobileTabId;
  onSelect: (id: ClassicMobileTabId) => void;
}) {
  return (
    <View style={[styles.bar, { backgroundColor: p.chrome, borderTopColor: p.border }]}>
      {TABS.map(([id, label]) => {
        const isAct = active === id;
        return (
          <Pressable
            key={id}
            onPress={() => onSelect(id)}
            style={[
              styles.item,
              isAct ? { borderTopWidth: 2, borderTopColor: p.accentBg } : null,
            ]}
          >
            <Text style={{ fontSize: 11.5, fontWeight: isAct ? '800' : '500', color: isAct ? p.ink : p.muted }}>
              {label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', borderTopWidth: 1 },
  item: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 11 },
});
