import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import {
  CASH_ACCOUNT_KIND_OPTIONS,
  accountKindLabel,
  formatBRL,
  type FinanceAccount,
} from '@saldo/core';
import type { ClassicPalette } from '@saldo/design-tokens';
import { useCashAccounts } from '@saldo/shared-hooks';
import { ClassicButton } from '../ui/ClassicButton';

/** Ledger Classic Mobile `Contas` screen with category filters and tap-to-open Account Detail. */
export function ClassicAccountsScreen({
  p,
  onNewAccount,
  onTransfer,
  onOpenAccount,
}: {
  p: ClassicPalette;
  onNewAccount: () => void;
  onTransfer: () => void;
  onOpenAccount: (acc: FinanceAccount) => void;
}) {
  const { overviews, filteredOverviews, filterKind, setFilterKind, totals } = useCashAccounts();

  return (
    <View style={{ flex: 1, backgroundColor: p.bg }}>
      <View style={[styles.toolbar, { backgroundColor: p.toolbar, borderBottomColor: p.border }]}>
        <ClassicButton p={p} label="+ Conta" primary compact onPress={onNewAccount} />
        <ClassicButton p={p} label="⇄ Transferir" compact disabled={overviews.length < 2} onPress={onTransfer} />
        <View style={{ flex: 1 }} />
        <Text style={{ fontSize: 12, fontWeight: '800', color: p.ink }}>{formatBRL(totals.balanceCents)}</Text>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={[styles.filterBar, { backgroundColor: p.head, borderBottomColor: p.border }]} contentContainerStyle={{ gap: 6, padding: 8 }}>
        <ClassicButton p={p} label={`Todas (${overviews.length})`} compact primary={filterKind === 'all'} onPress={() => setFilterKind('all')} />
        {Object.entries(CASH_ACCOUNT_KIND_OPTIONS).map(([k, lbl]) => (
          <ClassicButton key={k} p={p} label={lbl} compact primary={filterKind === k} onPress={() => setFilterKind(k)} />
        ))}
      </ScrollView>

      <ScrollView style={{ flex: 1 }}>
        {filteredOverviews.length === 0 ? (
          <View style={styles.empty}>
            <Text style={{ color: p.muted, fontSize: 13 }}>Nenhuma conta cadastrada nesta categoria.</Text>
          </View>
        ) : (
          filteredOverviews.map((o, idx) => (
            <Pressable
              key={o.account.id}
              onPress={() => onOpenAccount(o.account)}
              style={[
                styles.row,
                { backgroundColor: idx % 2 === 1 ? p.rowOdd : p.rowEven, borderBottomColor: p.grid },
              ]}
            >
              <View style={{ flex: 1 }}>
                <Text style={[styles.title, { color: p.ink }]}>{o.account.name}</Text>
                <Text style={[styles.sub, { color: p.muted }]}>
                  {accountKindLabel(o.account.kind)} · Projetado {formatBRL(o.projectedBalanceCents)}
                </Text>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={[styles.amt, { color: o.currentBalanceCents < 0 ? p.red : p.ink }]}>
                  {formatBRL(o.currentBalanceCents)}
                </Text>
                <Text style={{ fontSize: 10.5, color: p.blue, fontWeight: '700' }}>Extrato ›</Text>
              </View>
            </Pressable>
          ))
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  toolbar: { flexDirection: 'row', alignItems: 'center', gap: 6, padding: 8, borderBottomWidth: 1 },
  filterBar: { maxHeight: 48, borderBottomWidth: 1 },
  empty: { padding: 32, alignItems: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 11, borderBottomWidth: 1 },
  title: { fontSize: 13.5, fontWeight: '700' },
  sub: { fontSize: 11, marginTop: 2 },
  amt: { fontSize: 14, fontWeight: '800' },
});
