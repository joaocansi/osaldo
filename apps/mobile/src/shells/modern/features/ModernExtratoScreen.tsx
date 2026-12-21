import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import {
  Calendar,
  CheckCircle2,
  Clock,
  List,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react-native';
import { formatBRL, formatShortDate, type FinanceTransaction } from '@saldo/core';
import type { ModernPalette } from '@saldo/design-tokens';
import { useAgendaView, useLedgerRegister, useSaldo } from '@saldo/shared-hooks';
import { ModernButton } from '../ui/ModernButton';
import { ModernCard } from '../ui/ModernCard';
import { ModernCategoryIcon } from '../ui/ModernCategoryIcons';

const WEEKDAYS = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'] as const;

/** Modern Mobile `Extrato` matching Desktop Modern with category icons, status pills, and persistent Lista | Agenda switch. */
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
  const { month } = useSaldo();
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
        <ModernButton
          p={p}
          label="Lançamento"
          icon={<Plus size={14} color={p.onPrimary} />}
          compact
          primary
          onPress={() => onNewTxAtDate(agenda.selectedDate ?? undefined)}
        />
      </View>

      {/* Segmented Lista | Agenda toggle */}
      <View style={styles.rowBetween}>
        <View style={[styles.segmented, { backgroundColor: p.surface, borderColor: p.border }]}>
          <Pressable
            onPress={() => onViewModeChange('list')}
            style={[styles.segBtn, viewMode === 'list' && { backgroundColor: p.primary }]}
          >
            <List size={14} color={viewMode === 'list' ? p.onPrimary : p.muted} />
            <Text style={{ fontSize: 12.5, fontWeight: '700', color: viewMode === 'list' ? p.onPrimary : p.ink }}>
              Lista
            </Text>
          </Pressable>
          <Pressable
            onPress={() => onViewModeChange('agenda')}
            style={[styles.segBtn, viewMode === 'agenda' && { backgroundColor: p.primary }]}
          >
            <Calendar size={14} color={viewMode === 'agenda' ? p.onPrimary : p.muted} />
            <Text style={{ fontSize: 12.5, fontWeight: '700', color: viewMode === 'agenda' ? p.onPrimary : p.ink }}>
              Agenda
            </Text>
          </Pressable>
        </View>

        <View style={{ flexDirection: 'row', gap: 5 }}>
          {(['all', 'paid', 'pending'] as const).map((st) => (
            <ModernButton
              key={st}
              p={p}
              label={st === 'all' ? 'Todos' : st === 'paid' ? 'Pagos' : 'Pend.'}
              compact
              primary={ledger.statusFilter === st}
              onPress={() => ledger.setStatusFilter(st)}
            />
          ))}
        </View>
      </View>

      {/* Search bar with icon */}
      <View style={[styles.searchBox, { backgroundColor: p.surface, borderColor: p.border }]}>
        <Search size={15} color={p.muted} />
        <TextInput
          value={ledger.query}
          onChangeText={ledger.setQuery}
          placeholder="Buscar descrição, categoria ou conta..."
          placeholderTextColor={p.muted}
          style={[styles.searchInput, { color: p.ink }]}
        />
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
              {Array.from({ length: firstDow }, (_, idx) => <View key={`e-${idx}`} style={styles.dayCellEmpty} />)}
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
                        backgroundColor: isSel ? `${p.blue}1F` : p.surfaceAlt,
                        borderColor: isSel ? p.blue : p.border,
                      },
                    ]}
                  >
                    <Text style={{ fontSize: 12, fontWeight: '700', color: isSel ? p.blue : p.ink }}>{day}</Text>
                    {txs.length > 0 ? (
                      <View style={[styles.dotBadge, { backgroundColor: p.blue }]}>
                        <Text style={{ fontSize: 9, fontWeight: '800', color: '#FFFFFF' }}>{txs.length}</Text>
                      </View>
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
                <ModernButton
                  p={p}
                  label="Lançar neste dia"
                  icon={<Plus size={13} color={p.onPrimary} />}
                  compact
                  primary
                  onPress={() => onNewTxAtDate(agenda.selectedDate ?? undefined)}
                />
              ) : null}
            </View>
            {selectedTxs.length === 0 ? (
              <Text style={{ fontSize: 12.5, color: p.muted }}>Sem lançamentos nesta data.</Text>
            ) : (
              selectedTxs.map((tx) => (
                <Pressable key={tx.id} onPress={() => onEditTx(tx)} style={[styles.txRow, { borderBottomColor: p.border }]}>
                  <View style={[styles.catBadge, { backgroundColor: p.surfaceAlt }]}>
                    <ModernCategoryIcon category={tx.category} size={15} color={p.muted} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 13.5, fontWeight: '700', color: p.ink }}>{tx.name}</Text>
                    <Text style={{ fontSize: 11.5, color: p.muted }}>{tx.category}</Text>
                  </View>
                  <Text style={{ fontSize: 13.5, fontWeight: '800', color: tx.type === 'income' ? p.green : p.red }}>
                    {tx.type === 'income' ? '+' : '-'}{formatBRL(tx.amountCents)}
                  </Text>
                </Pressable>
              ))
            )}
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
                  <View style={[styles.catBadge, { backgroundColor: p.surfaceAlt }]}>
                    <ModernCategoryIcon category={tx.category} size={16} color={p.muted} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text numberOfLines={1} style={{ fontSize: 13.5, fontWeight: '700', color: p.ink }}>
                      {tx.name}
                      {tx.installmentCount > 1 ? ` (${tx.installmentNumber}/${tx.installmentCount})` : ''}
                      {tx.seriesId ? ' · Mensal' : ''}
                    </Text>
                    <Text numberOfLines={1} style={{ fontSize: 11.5, color: p.muted, marginTop: 2 }}>
                      {formatShortDate(tx.date)} · {tx.category} · {ledger.accountById.get(tx.accountId)?.name ?? 'Conta removida'}
                    </Text>
                    <View style={styles.metaRow}>
                      <Pressable
                        onPress={() => void ledger.togglePaid(tx)}
                        style={[
                          styles.pillStatus,
                          {
                            backgroundColor: paid ? `${p.green}16` : `${p.amber}16`,
                            borderColor: paid ? `${p.green}44` : `${p.amber}44`,
                          },
                        ]}
                      >
                        {paid ? (
                          <CheckCircle2 size={11} color={p.green} />
                        ) : (
                          <Clock size={11} color={p.amber} />
                        )}
                        <Text style={{ fontSize: 10.5, fontWeight: '700', color: paid ? p.green : p.amber }}>
                          {paid ? 'Pago' : tx.projected ? 'Previsto' : 'Pendente'}
                        </Text>
                      </Pressable>
                    </View>
                  </View>
                  <View style={{ alignItems: 'flex-end', gap: 6 }}>
                    <Text style={{ fontSize: 13.5, fontWeight: '800', color: tx.type === 'income' ? p.green : p.red }}>
                      {tx.type === 'income' ? '+' : '-'}{formatBRL(tx.amountCents)}
                    </Text>
                    <View style={{ flexDirection: 'row', gap: 6 }}>
                      <Pressable onPress={() => onEditTx(tx)} style={{ padding: 2 }}>
                        <Pencil size={13} color={p.muted} />
                      </Pressable>
                      <Pressable onPress={() => onDeleteTx(tx)} style={{ padding: 2 }}>
                        <Trash2 size={13} color={p.muted} />
                      </Pressable>
                    </View>
                  </View>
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
  body: { padding: 14, gap: 12, paddingBottom: 28 },
  title: { fontSize: 22, fontWeight: '800', letterSpacing: -0.4 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  segmented: {
    flexDirection: 'row',
    borderRadius: 12,
    borderWidth: 1,
    padding: 3,
    gap: 2,
  },
  segBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 9,
  },
  searchBox: {
    height: 40,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  searchInput: { flex: 1, fontSize: 13.5, paddingVertical: 0 },
  calRow: { flexDirection: 'row' },
  weekHdr: { width: '14.28%', textAlign: 'center', fontSize: 11, fontWeight: '700' },
  calGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 4 },
  dayCellEmpty: { width: '13.1%', minHeight: 42 },
  dayCell: {
    width: '13.1%',
    minHeight: 42,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    paddingVertical: 4,
  },
  dotBadge: { minWidth: 16, height: 14, borderRadius: 7, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  catBadge: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  txRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingBottom: 10, borderBottomWidth: 1 },
  txRowPad: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 13, borderBottomWidth: 1 },
  metaRow: { flexDirection: 'row', marginTop: 6 },
  pillStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 99,
    borderWidth: 1,
  },
});
