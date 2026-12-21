import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { formatBRL, formatShortDate, type FinanceTransaction } from '@saldo/core';
import type { ModernPalette } from '@saldo/design-tokens';
import { useAgendaView, useLedgerRegister, useSaldo } from '@saldo/shared-hooks';
import { ModernButton } from '../ui/ModernButton';
import { ModernCard } from '../ui/ModernCard';
import { ModernMonthStepper } from '../ui/ModernMonthStepper';

const WEEKDAYS = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'] as const;

/** Modern Mobile `Extrato` with persistent `Lista | Agenda` switch and day-selected transaction launcher. */
export function ModernExtratoScreen({
  p,
  viewMode,
  onViewModeChange,
  onNewTxAtDate,
  onEditTx,
  onDeleteTx,
}: {
  p: ModernPalette;
  viewMode: 'list' | 'agenda';
  onViewModeChange: (m: 'list' | 'agenda') => void;
  onNewTxAtDate: (isoDate?: string) => void;
  onEditTx: (tx: FinanceTransaction) => void;
  onDeleteTx: (tx: FinanceTransaction) => void;
}) {
  const { month, setMonth } = useSaldo();
  const ledger = useLedgerRegister();
  const agenda = useAgendaView(ledger.filtered);

  const [yStr, mStr] = month.split('-');
  const year = Number(yStr);
  const monthIdx = Number(mStr) - 1;
  const daysInMonth = new Date(year, monthIdx + 1, 0).getDate();
  const firstDow = (new Date(year, monthIdx, 1).getDay() + 6) % 7;
  const selectedTxs = agenda.selectedDate ? (agenda.byDate.get(agenda.selectedDate) ?? []) : [];

  return (
    <ScrollView contentContainerStyle={styles.body}>
      <View style={styles.rowBetween}>
        <Text style={[styles.title, { color: p.ink }]}>Extrato</Text>
        <ModernMonthStepper p={p} month={month} onChange={setMonth} />
      </View>

      {/* Persistent Lista | Agenda Switch + Search */}
      <View style={styles.rowBetween}>
        <View style={{ flexDirection: 'row', gap: 6 }}>
          <ModernButton p={p} label="Lista" compact primary={viewMode === 'list'} onPress={() => onViewModeChange('list')} />
          <ModernButton p={p} label="Agenda" compact primary={viewMode === 'agenda'} onPress={() => onViewModeChange('agenda')} />
        </View>
        <ModernButton p={p} label="+ Lançar" compact primary onPress={() => onNewTxAtDate(agenda.selectedDate ?? undefined)} />
      </View>

      <TextInput
        value={ledger.query}
        onChangeText={ledger.setQuery}
        placeholder="Buscar descrição, categoria ou conta..."
        placeholderTextColor={p.muted}
        style={[styles.search, { backgroundColor: p.surface, borderColor: p.border, color: p.ink }]}
      />

      <View style={{ flexDirection: 'row', gap: 6 }}>
        {(['all', 'paid', 'pending'] as const).map((st) => (
          <ModernButton
            key={st}
            p={p}
            label={st === 'all' ? 'Todos' : st === 'paid' ? 'Pagos' : 'Pendentes'}
            compact
            primary={ledger.statusFilter === st}
            onPress={() => ledger.setStatusFilter(st)}
          />
        ))}
      </View>

      {viewMode === 'agenda' ? (
        <>
          <ModernCard p={p} style={{ gap: 8 }}>
            <View style={styles.calRow}>
              {WEEKDAYS.map((w, i) => (
                <Text key={i} style={[styles.weekHdr, { color: p.muted }]}>{w}</Text>
              ))}
            </View>
            <View style={styles.calGrid}>
              {Array.from({ length: firstDow }, (_, idx) => <View key={`e-${idx}`} style={styles.dayCell} />)}
              {Array.from({ length: daysInMonth }, (_, i) => {
                const day = String(i + 1).padStart(2, '0');
                const iso = `${month}-${day}`;
                const txs = agenda.byDate.get(iso) ?? [];
                const isSel = agenda.selectedDate === iso;
                return (
                  <Pressable
                    key={iso}
                    onPress={() => agenda.setSelectedDate(iso)}
                    style={[
                      styles.dayCell,
                      {
                        backgroundColor: isSel ? `${p.blue}22` : p.surfaceAlt,
                        borderColor: isSel ? p.blue : p.border,
                      },
                    ]}
                  >
                    <Text style={{ fontSize: 12, fontWeight: '700', color: isSel ? p.blue : p.ink }}>{day}</Text>
                    {txs.length > 0 ? (
                      <Text style={{ fontSize: 9.5, fontWeight: '800', color: p.blue }}>{txs.length}x</Text>
                    ) : null}
                  </Pressable>
                );
              })}
            </View>
          </ModernCard>

          <ModernCard p={p} style={{ gap: 10 }}>
            <View style={styles.rowBetween}>
              <Text style={{ fontSize: 14, fontWeight: '800', color: p.ink }}>
                {agenda.selectedDate ? formatShortDate(agenda.selectedDate) : 'Toque em um dia'}
              </Text>
              {agenda.selectedDate ? (
                <ModernButton p={p} label="+ Lançar neste dia" compact primary onPress={() => onNewTxAtDate(agenda.selectedDate ?? undefined)} />
              ) : null}
            </View>
            {selectedTxs.map((tx) => (
              <Pressable key={tx.id} onPress={() => onEditTx(tx)} style={[styles.txRow, { borderBottomColor: p.border }]}>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 13.5, fontWeight: '700', color: p.ink }}>{tx.name}</Text>
                  <Text style={{ fontSize: 11.5, color: p.muted }}>{tx.category}</Text>
                </View>
                <Text style={{ fontSize: 13.5, fontWeight: '800', color: tx.type === 'income' ? p.green : p.red }}>
                  {tx.type === 'income' ? '+' : '-'}{formatBRL(tx.amountCents)}
                </Text>
              </Pressable>
            ))}
          </ModernCard>
        </>
      ) : (
        <ModernCard p={p} style={{ padding: 0, overflow: 'hidden' }}>
          {ledger.filtered.length === 0 ? (
            <Text style={{ color: p.muted, textAlign: 'center', padding: 28 }}>Nenhum lançamento neste mês.</Text>
          ) : (
            ledger.filtered.map((tx) => {
              const paid = tx.status === 'paid';
              return (
                <Pressable key={tx.id} onPress={() => onEditTx(tx)} style={[styles.txRowPad, { borderBottomColor: p.border }]}>
                  <View style={{ flex: 1 }}>
                    <Text numberOfLines={1} style={{ fontSize: 14, fontWeight: '700', color: p.ink }}>
                      {tx.name}
                      {tx.installmentCount > 1 ? ` (${tx.installmentNumber}/${tx.installmentCount})` : ''}
                      {tx.seriesId ? ' · Mensal' : ''}
                    </Text>
                    <Text style={{ fontSize: 11.5, color: p.muted, marginTop: 2 }}>
                      {formatShortDate(tx.date)} · {tx.category} · {ledger.accountById.get(tx.accountId)?.name ?? 'Conta removida'}
                    </Text>
                  </View>
                  <Pressable
                    onPress={() => void ledger.togglePaid(tx)}
                    style={[
                      styles.pillStatus,
                      {
                        backgroundColor: paid ? `${p.green}18` : `${p.amber}18`,
                        borderColor: paid ? `${p.green}44` : `${p.amber}44`,
                      },
                    ]}
                  >
                    <Text style={{ fontSize: 10.5, fontWeight: '700', color: paid ? p.green : p.amber }}>
                      {paid ? 'Pago' : tx.projected ? 'Prev.' : 'Pend.'}
                    </Text>
                  </Pressable>
                  <Text style={{ fontSize: 13.5, fontWeight: '800', color: tx.type === 'income' ? p.green : p.red }}>
                    {tx.type === 'income' ? '+' : '-'}{formatBRL(tx.amountCents)}
                  </Text>
                  <Pressable onPress={() => onDeleteTx(tx)} style={{ padding: 4 }}>
                    <Text style={{ color: p.muted }}>✕</Text>
                  </Pressable>
                </Pressable>
              );
            })
          )}
        </ModernCard>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  body: { padding: 16, gap: 12, paddingBottom: 28 },
  title: { fontSize: 22, fontWeight: '800' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  search: { height: 40, paddingHorizontal: 12, borderRadius: 12, borderWidth: 1, fontSize: 13.5 },
  calRow: { flexDirection: 'row' },
  weekHdr: { width: '14.28%', textAlign: 'center', fontSize: 11, fontWeight: '700' },
  calGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 4 },
  dayCell: {
    width: '13.1%',
    minHeight: 42,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 4,
  },
  txRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingBottom: 8, borderBottomWidth: 1 },
  txRowPad: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 14, borderBottomWidth: 1 },
  pillStatus: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 99, borderWidth: 1 },
});
