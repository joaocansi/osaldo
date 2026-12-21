import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Check, Pencil, Plus, Trash2 } from 'lucide-react-native';
import { formatBRL, type FinanceTransaction } from '@saldo/core';
import type { ClassicPalette } from '@saldo/design-tokens';
import { useFixedAndInstallments, useLedgerRegister } from '@saldo/shared-hooks';
import { ClassicButton } from '../ui/ClassicButton';

/** Ledger Classic Mobile `Fixos & Parcelados` screen with 3-KPI bar, filters, and quick actions. */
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
  const { items, totalCommittedCents } = useFixedAndInstallments();
  const paidCents = items
    .filter((t) => t.status === 'paid')
    .reduce((acc, t) => acc + t.amountCents, 0);
  const pendingCents = Math.max(0, totalCommittedCents - paidCents);
  const totalCents = totalCommittedCents;
  const { togglePaid, accountById } = useLedgerRegister();
  const [filter, setFilter] = useState<'all' | 'recurring' | 'installment'>('all');

  const visible = items.filter((t) => {
    if (filter === 'recurring') return Boolean(t.seriesId) || t.recurrence === 'monthly';
    if (filter === 'installment') return t.installmentCount > 1;
    return true;
  });

  return (
    <View style={{ flex: 1, backgroundColor: p.bg }}>
      <View style={[styles.kpiBar, { backgroundColor: p.rowEven, borderBottomColor: p.border }]}>
        <View style={[styles.kpiCell, { borderRightColor: p.grid }]}>
          <Text style={[styles.kpiLabel, { color: p.muted }]}>COMPROMETIDO</Text>
          <Text style={[styles.kpiVal, { color: p.ink }]}>{formatBRL(totalCents)}</Text>
        </View>
        <View style={[styles.kpiCell, { borderRightColor: p.grid }]}>
          <Text style={[styles.kpiLabel, { color: p.muted }]}>JÁ PAGO</Text>
          <Text style={[styles.kpiVal, { color: p.green }]}>{formatBRL(paidCents)}</Text>
        </View>
        <View style={styles.kpiCell}>
          <Text style={[styles.kpiLabel, { color: p.muted }]}>FALTA PAGAR</Text>
          <Text style={[styles.kpiVal, { color: p.amber }]}>{formatBRL(pendingCents)}</Text>
        </View>
      </View>

      <View style={[styles.toolbar, { backgroundColor: p.toolbar, borderBottomColor: p.border }]}>
        <ClassicButton p={p} label={`Todos (${items.length})`} compact primary={filter === 'all'} onPress={() => setFilter('all')} />
        <ClassicButton p={p} label="Fixos" compact primary={filter === 'recurring'} onPress={() => setFilter('recurring')} />
        <ClassicButton p={p} label="Parcelas" compact primary={filter === 'installment'} onPress={() => setFilter('installment')} />
        <View style={{ flex: 1 }} />
        <ClassicButton
          p={p}
          label="Fixo"
          icon={<Plus size={13} color={p.accentInk} />}
          primary
          compact
          onPress={onNewTx}
        />
      </View>

      <ScrollView style={{ flex: 1 }}>
        {visible.length === 0 ? (
          <View style={styles.empty}>
            <Text style={{ color: p.muted, fontSize: 13 }}>Nenhum fixo ou parcelado neste mês.</Text>
            <ClassicButton
              p={p}
              label="Novo fixo"
              icon={<Plus size={13} color={p.accentInk} />}
              primary
              compact
              onPress={onNewTx}
            />
          </View>
        ) : (
          visible.map((tx, idx) => {
            const paid = tx.status === 'paid';
            const day = tx.dueDate.slice(8, 10);
            return (
              <Pressable
                key={tx.id}
                onPress={() => onEditTx(tx)}
                style={[
                  styles.row,
                  { backgroundColor: idx % 2 === 1 ? p.rowOdd : p.rowEven, borderBottomColor: p.grid },
                ]}
              >
                <View style={[styles.dayBox, { backgroundColor: p.head, borderColor: p.border }]}>
                  <Text style={{ fontSize: 12, fontWeight: '800', color: p.ink }}>{day}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text numberOfLines={1} style={[styles.title, { color: p.ink }]}>{tx.name}</Text>
                  <Text numberOfLines={1} style={[styles.sub, { color: p.muted }]}>
                    {tx.installmentCount > 1 ? `Parcela ${tx.installmentNumber}/${tx.installmentCount}` : 'Recorrente mensal'}
                    {' · '}
                    {accountById.get(tx.accountId)?.name ?? 'Conta removida'}
                  </Text>
                </View>
                <View style={{ alignItems: 'flex-end', gap: 4 }}>
                  <Text style={[styles.amt, { color: p.red }]}>-{formatBRL(tx.amountCents)}</Text>
                  <ClassicButton
                    p={p}
                    label={paid ? 'Pago' : 'Pagar'}
                    icon={paid ? <Check size={11} color={p.ink} /> : undefined}
                    primary={!paid}
                    compact
                    onPress={() => void togglePaid(tx)}
                  />
                </View>
                <View style={styles.actions}>
                  <Pressable onPress={() => onEditTx(tx)} style={styles.iconAct}>
                    <Pencil size={13} color={p.muted} />
                  </Pressable>
                  <Pressable onPress={() => onDeleteTx(tx)} style={styles.iconAct}>
                    <Trash2 size={13} color={p.muted} />
                  </Pressable>
                </View>
              </Pressable>
            );
          })
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  kpiBar: { flexDirection: 'row', borderBottomWidth: 1 },
  kpiCell: { flex: 1, paddingHorizontal: 8, paddingVertical: 8, borderRightWidth: 1, borderRightColor: 'transparent' },
  kpiLabel: { fontSize: 9, fontWeight: '800' },
  kpiVal: { fontSize: 13, fontWeight: '800', marginTop: 2 },
  toolbar: { flexDirection: 'row', alignItems: 'center', gap: 6, padding: 8, borderBottomWidth: 1 },
  empty: { padding: 32, alignItems: 'center', gap: 10 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 10, paddingVertical: 10, borderBottomWidth: 1 },
  dayBox: { width: 32, height: 32, borderRadius: 3, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 13, fontWeight: '700' },
  sub: { fontSize: 11, marginTop: 2 },
  amt: { fontSize: 13, fontWeight: '800' },
  actions: { flexDirection: 'row', gap: 2 },
  iconAct: { padding: 4 },
});
