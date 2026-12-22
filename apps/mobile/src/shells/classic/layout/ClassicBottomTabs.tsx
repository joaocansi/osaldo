import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  CreditCard,
  Landmark,
  LayoutGrid,
  Plus,
  TableProperties,
} from 'lucide-react-native';
import type { ClassicPalette } from '@saldo/design-tokens';
import { triggerImpactHaptic, triggerSelectionHaptic } from '../../../adapters/mobile-haptics';

export type ClassicMobileTabId = 'ledger' | 'accounts' | 'cards' | 'more';

/**
 * Edge-to-edge 5-slot Ledger Classic bottom navigation bar with Android gesture/nav bar insets,
 * Material ripple feedback, and haptics.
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
  const insets = useSafeAreaInsets();
  const ripple = { color: p.dark ? 'rgba(255,255,255,0.14)' : 'rgba(0,0,0,0.08)' };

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
        android_ripple={ripple}
        onPress={() => {
          triggerSelectionHaptic();
          onSelect(id);
        }}
        style={({ pressed }) => [
          styles.tab,
          {
            borderTopWidth: 2,
            borderTopColor: isAct ? p.accentBg : 'transparent',
            opacity: pressed ? 0.72 : 1,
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
    <View
      style={[
        styles.outer,
        {
          paddingBottom: insets.bottom,
          backgroundColor: p.chrome,
          borderTopColor: p.border,
        },
      ]}
    >
      <View style={styles.bar}>
        {renderTab('ledger', 'Razão', TableProperties)}
        {renderTab('accounts', 'Contas', Landmark)}
        <View style={styles.centerSlot}>
          <Pressable
            accessibilityLabel="Novo lançamento"
            android_ripple={{ color: 'rgba(255,255,255,0.24)' }}
            onPress={() => {
              triggerImpactHaptic();
              onNewTx();
            }}
            style={({ pressed }) => [
              styles.addBtn,
              { backgroundColor: p.accentBg, opacity: pressed ? 0.8 : 1 },
            ]}
          >
            <Plus size={20} color={p.accentInk} strokeWidth={2.5} />
          </Pressable>
        </View>
        {renderTab('cards', 'Cartões', CreditCard)}
        {renderTab('more', 'Mais', LayoutGrid)}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: {
    borderTopWidth: 1,
  },
  bar: {
    height: 58,
    flexDirection: 'row',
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
    width: 44,
    height: 36,
    borderRadius: 4,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
});
