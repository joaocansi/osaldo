import { StyleSheet, Text, View } from 'react-native';
import type { ClassicPalette } from '@saldo/design-tokens';
import { ClassicButton } from '../ui/ClassicButton';
import { ClassicMonthStepper } from '../ui/ClassicMonthStepper';

/** Dense utilitarian top bar for Ledger Classic Mobile. */
export function ClassicMobileHeader({
  p,
  month,
  onChangeMonth,
  onNewTx,
}: {
  p: ClassicPalette;
  month: string;
  onChangeMonth: (next: string) => void;
  onNewTx: () => void;
}) {
  return (
    <View style={[styles.header, { backgroundColor: p.chrome, borderBottomColor: p.border }]}>
      <Text style={[styles.brand, { color: p.ink }]}>Saldo</Text>
      <ClassicMonthStepper p={p} month={month} onChange={onChangeMonth} />
      <ClassicButton p={p} label="+ Novo" primary compact onPress={onNewTx} />
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    gap: 8,
  },
  brand: { fontSize: 15, fontWeight: '800' },
});
