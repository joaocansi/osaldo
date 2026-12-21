import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  CreditCard,
  Landmark,
  LayoutGrid,
  Plus,
  TableProperties,
} from 'lucide-react-native';
import type { ClassicPalette } from '@saldo/design-tokens';

export type ClassicMobileTabId = 'ledger' | 'accounts' | 'cards' | 'more';

/**
 * 5-slot Ledger Classic bottom navigation bar matching the Flutter Classic Mobile design:
 * Razão · Contas · Centered navy `+` action · Cartões · Mais (with crisp vector icons).
 */
export function ClassicBottomTabs({
  p,
  active,
  onSelect,
  onNewTx,
}: {
  p: ClassicPalette;
  active: ClassicMobileTabId;
  onSelect: (id: ClassicMobileTabId) => void;
  onNewTx: () => void;
}) {
  const renderTab = (
    id: ClassicMobileTabId,
    label: string,
    Icon: typeof TableProperties,
  ) => {
    const isAct = active === id;
    const color = isAct ? p.accentBg : p.muted;
    return (
      <Pressable
        key={id}
        onPress={() => onSelect(id)}
        style={[
          styles.tab,
          {
            borderTopWidth: 2,
            borderTopColor: isAct ? p.accentBg : 'transparent',
          },
        ]}
      >
        <Icon size={18} color={color} strokeWidth={isAct ? 2.2 : 1.7} />
        <Text
          numberOfLines={1}
          style={[
            styles.label,
            { color: isAct ? p.ink : p.muted, fontWeight: isAct ? '800' : '600' },
          ]}
        >
          {label}
        </Text>
      </Pressable>
    );
  };

  return (
    <View style={[styles.bar, { backgroundColor: p.chrome, borderTopColor: p.border }]}>
      {renderTab('ledger', 'Razão', TableProperties)}
      {renderTab('accounts', 'Contas', Landmark)}
      <View style={styles.centerSlot}>
        <Pressable
          accessibilityLabel="Novo lançamento"
          onPress={onNewTx}
          style={[styles.addBtn, { backgroundColor: p.accentBg }]}
        >
          <Plus size={20} color={p.accentInk} strokeWidth={2.5} />
        </Pressable>
      </View>
      {renderTab('cards', 'Cartões', CreditCard)}
      {renderTab('more', 'Mais', LayoutGrid)}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    height: 58,
    flexDirection: 'row',
    borderTopWidth: 1,
    alignItems: 'stretch',
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    paddingBottom: 2,
  },
  label: {
    fontSize: 10.5,
  },
  centerSlot: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addBtn: {
    width: 42,
    height: 36,
    borderRadius: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
