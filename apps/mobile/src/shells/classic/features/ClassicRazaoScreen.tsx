import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import {
  formatBRL,
  formatNumericBRL,
  formatShortDate,
  type FinanceTransaction,
} from '@saldo/core';
import type { ClassicPalette } from '@saldo/design-tokens';
import {
  useAnalytics,
  useCashAccounts,
  useLedgerRegister,
} from '@saldo/shared-hooks';
import { ClassicButton } from '../ui/ClassicButton';

/** Dense Ledger Classic Mobile `Razão` screen with month-aware KPI strip, filters & running balance. */
export function ClassicRazaoScreen({
  p,
  onNewTx,
  onTransfer,
  onEditTx,
  onDeleteTx,
}: {
  p: ClassicPalette;
  onNewTx: () => void;
  onTransfer: () => void;
  onEditTx: (tx: FinanceTransaction) => void;
  onDeleteTx: (tx: FinanceTransaction) => void;
}) {
  const { overviews, totals: cash } = useCashAccounts();
  const { availableBalanceForMonthCents, projectedAfterCardsCents } = useAnalytics(1);
  const ledger = useLedgerRegister();

  return (
    <View style={{ flex: 1, backgroundColor: p.bg }}>
      {/* 4-KPI Strip */}
      <View style={[styles.kpiGrid, { backgroundColor: p.rowEven, borderBottomColor: p.border }]}>
        <View style={[styles.kpiCell, { borderRightColor: p.grid }]}>
          <Text style={[styles.kpiLabel, { color: p.muted }]}>{cash.isFutureMonth ? 'PREVISTO' : 'SALDO'}</Text>
          <Text style={[styles.kpiVal, { color: availableBalanceForMonthCents < 0 ? p.red : p.ink }]}>{formatBRL(availableBalanceForMonthCents)}</Text>
        </View>
        <View style={[styles.kpiCell, { borderRightColor: p.grid }]}>
          <Text style={[styles.kpiLabel, { color: p.muted }]}>ENTRADAS</Text>
          <Text style={[styles.kpiVal, { color: p.green }]}>+{formatBRL(cash.totalMonthIncomeCents)}</Text>
        </View>
        <View style={[styles.kpiCell, { borderRightColor: p.grid }]}>
          <Text style={[styles.kpiLabel, { color: p.muted }]}>SAÍDAS</Text>
          <Text style={[styles.kpiVal, { color: p.red }]}>-{formatBRL(cash.totalMonthExpenseCents)}</Text>
        </View>
        <View style={styles.kpiCell}>
          <Text style={[styles.kpiLabel, { color: p.muted }]}>FIM MÊS</Text>
          <Text style={[styles.kpiVal, { color: projectedAfterCardsCents < 0 ? p.red : p.blue }]}>
            {formatBRL(projectedAfterCardsCents)}
          </Text>
        </View>
      </View>

      {/* Toolbar */}
      <View style={[styles.toolbar, { backgroundColor: p.toolbar, borderBottomColor: p.border }]}>
        <TextInput
          value={ledger.query}
          onChangeText={ledger.setQuery}
          placeholder="Filtrar descrição, categoria..."
          placeholderTextColor={p.muted}
          style={[styles.search, { backgroundColor: p.bg, borderColor: p.border, color: p.ink }]}
        />
        <ClassicButton
          p={p}
          label={ledger.statusFilter === 'all' ? 'Todos' : ledger.statusFilter === 'pending' ? 'Pend.' : 'Pagos'}
          compact
          onPress={() =>
            ledger.setStatusFilter(
              ledger.statusFilter === 'all' ? 'pending' : ledger.statusFilter === 'pending' ? 'paid' : 'all',
            )
          }
        />
        <ClassicButton p={p} label="⇄" compact disabled={overviews.length < 2} onPress={onTransfer} />
      </View>

      {/* Register Rows */}
      <ScrollView style={{ flex: 1 }}>
        {ledger.runningRows.length === 0 ? (
          <View style={styles.empty}>
            <Text style={{ color: p.muted, fontSize: 13 }}>Nenhum lançamento neste mês.</Text>
            <ClassicButton p={p} label="+ Novo lançamento" primary compact onPress={onNewTx} />
          </View>
        ) : (
          ledger.runningRows.map(({ tx, runningBalanceCents }, idx) => {
            const paid = tx.status === 'paid';
            const acc = ledger.accountById.get(tx.accountId);
            return (
              <Pressable
                key={tx.id}
                onPress={() => onEditTx(tx)}
                style={[
                  styles.row,
                  { backgroundColor: idx % 2 === 1 ? p.rowOdd : p.rowEven, borderBottomColor: p.grid },
                ]}
              >
                <Pressable
                  onPress={() => void ledger.togglePaid(tx)}
                  style={[
                    styles.badge,
                    {
                      borderColor: paid ? p.green : p.amber,
                      backgroundColor: paid ? `${p.green}18` : `${p.amber}18`,
                    },
                  ]}
                >
                  <Text style={{ color: paid ? p.green : p.amber, fontSize: 10, fontWeight: '800' }}>
                    {paid ? 'PAGO' : tx.projected ? 'PREV' : 'PEND'}
                  </Text>
                </Pressable>
                <View style={{ flex: 1 }}>
                  <Text numberOfLines={1} style={[styles.title, { color: p.ink }]}>
                    {tx.name}
                    {tx.installmentCount > 1 ? ` [${tx.installmentNumber}/${tx.installmentCount}]` : ''}
                    {tx.seriesId ? ' · Mensal' : ''}
                  </Text>
                  <Text numberOfLines={1} style={[styles.sub, { color: p.muted }]}>
                    {formatShortDate(tx.date, true)} · {tx.category} · {acc?.name ?? 'Conta removida'}
                  </Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={[styles.amt, { color: tx.type === 'income' ? p.green : p.red }]}>
                    {tx.type === 'income' ? '+' : '-'}{formatNumericBRL(tx.amountCents)}
                  </Text>
                  <Text style={[styles.running, { color: p.muted }]}>
                    Acum. {formatNumericBRL(runningBalanceCents)}
                  </Text>
                </View>
                <Pressable onPress={() => onDeleteTx(tx)} style={styles.delBtn}>
                  <Text style={{ color: p.muted, fontSize: 13 }}>✕</Text>
                </Pressable>
              </Pressable>
            );
          })
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  kpiGrid: { flexDirection: 'row', borderBottomWidth: 1 },
  kpiCell: { flex: 1, paddingHorizontal: 8, paddingVertical: 8, borderRightWidth: 1 },
  kpiLabel: { fontSize: 9.5, fontWeight: '800' },
  kpiVal: { fontSize: 12.5, fontWeight: '800', marginTop: 2 },
  toolbar: { flexDirection: 'row', alignItems: 'center', gap: 6, padding: 8, borderBottomWidth: 1 },
  search: { flex: 1, height: 30, paddingHorizontal: 8, borderWidth: 1, borderRadius: 3, fontSize: 12.5 },
  empty: { padding: 32, alignItems: 'center', gap: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 10, paddingVertical: 9, borderBottomWidth: 1 },
  badge: { paddingHorizontal: 6, paddingVertical: 3, borderRadius: 2, borderWidth: 1 },
  title: { fontSize: 13, fontWeight: '700' },
  sub: { fontSize: 11, marginTop: 2 },
  amt: { fontSize: 13, fontWeight: '800' },
  running: { fontSize: 10, marginTop: 1 },
  delBtn: { paddingHorizontal: 4, paddingVertical: 4 },
});
