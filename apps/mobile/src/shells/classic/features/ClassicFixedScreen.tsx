import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { formatBRL, type FinanceTransaction } from '@saldo/core';
import type { ClassicPalette } from '@saldo/design-tokens';
import { useFixedAndInstallments, useLedgerRegister } from '@saldo/shared-hooks';
import { ClassicButton } from '../ui/ClassicButton';

/** Ledger Classic Mobile `Fixos & Parcelados` screen with infinite recurrence support. */
export function ClassicFixedScreen({
  p,
  onNewTx,
  onEditTx,
  onDeleteTx,
}: {
  p: ClassicPalette;
  onNewTx: () => void;
  onEditTx: (tx: FinanceTransaction) => void;
  onDeleteTx: (tx: FinanceTransaction) => void;
}) {
  const fixed = useFixedAndInstallments();
  const { togglePaid } = useLedgerRegister();

  return (
    <View style={{ flex: 1, backgroundColor: p.bg }}>
      <View style={[styles.toolbar, { backgroundColor: p.toolbar, borderBottomColor: p.border }]}>
        <ClassicButton p={p} label={`Todos (${fixed.allFixed.length})`} compact primary={fixed.filterKind === 'all'} onPress={() => fixed.setFilterKind('all')} />
        <ClassicButton p={p} label="Fixos" compact primary={fixed.filterKind === 'recurring'} onPress={() => fixed.setFilterKind('recurring')} />
        <ClassicButton p={p} label="Parcelas" compact primary={fixed.filterKind === 'installment'} onPress={() => fixed.setFilterKind('installment')} />
        <View style={{ flex: 1 }} />
        <ClassicButton p={p} label="+ Fixo" primary compact onPress={onNewTx} />
      </View>
      <View style={[styles.summary, { backgroundColor: p.head, borderBottomColor: p.border }]}>
        <Text style={{ fontSize: 11, fontWeight: '800', color: p.muted }}>COMPROMETIDO NO MÊS</Text>
        <Text style={{ fontSize: 13, fontWeight: '800', color: p.red }}>{formatBRL(fixed.totalCommittedCents)}</Text>
      </View>
      <ScrollView style={{ flex: 1 }}>
        {fixed.items.length === 0 ? (
          <View style={styles.empty}>
            <Text style={{ color: p.muted, fontSize: 13 }}>Nenhum fixo ou parcelado neste mês.</Text>
          </View>
        ) : (
          fixed.items.map((tx, idx) => (
            <Pressable
              key={tx.id}
              onPress={() => onEditTx(tx)}
              style={[
                styles.row,
                { backgroundColor: idx % 2 === 1 ? p.rowOdd : p.rowEven, borderBottomColor: p.grid },
              ]}
            >
              <View style={{ flex: 1 }}>
                <Text style={[styles.title, { color: p.ink }]}>{tx.name}</Text>
                <Text style={[styles.sub, { color: p.muted }]}>
                  Dia {tx.dueDate.slice(8, 10)} · {tx.installmentCount > 1 ? `Parcela ${tx.installmentNumber}/${tx.installmentCount}` : 'Recorrente contínua'}
                </Text>
              </View>
              <Text style={[styles.amt, { color: p.red }]}>-{formatBRL(tx.amountCents)}</Text>
              <ClassicButton p={p} label={tx.status === 'paid' ? 'Pago' : 'Pagar'} compact primary={tx.status !== 'paid'} onPress={() => void togglePaid(tx)} />
              <Pressable onPress={() => onDeleteTx(tx)} style={{ padding: 4 }}>
                <Text style={{ color: p.muted, fontSize: 13 }}>✕</Text>
              </Pressable>
            </Pressable>
          ))
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  toolbar: { flexDirection: 'row', alignItems: 'center', gap: 6, padding: 8, borderBottomWidth: 1 },
  summary: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 12, paddingVertical: 8, borderBottomWidth: 1 },
  empty: { padding: 32, alignItems: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, paddingVertical: 10, borderBottomWidth: 1 },
  title: { fontSize: 13, fontWeight: '700' },
  sub: { fontSize: 11, marginTop: 2 },
  amt: { fontSize: 13, fontWeight: '800' },
});
