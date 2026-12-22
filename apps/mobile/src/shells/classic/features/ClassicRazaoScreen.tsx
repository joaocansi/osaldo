import { useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import {
  ArrowLeftRight,
  ChevronDown,
  ChevronUp,
  FolderTree,
  Pencil,
  Plus,
  Search,
  Terminal,
  Trash2,
} from 'lucide-react-native';
import {
  formatBRL,
  formatNumericBRL,
  formatShortDate,
  formatShortMonthLabel,
  type FinanceTransaction,
} from '@saldo/core';
import type { ClassicPalette } from '@saldo/design-tokens';
import {
  useAnalytics,
  useCashAccounts,
  useCreditCards,
  useDriveSync,
  useLedgerRegister,
  useSaldo,
} from '@saldo/shared-hooks';
import { ClassicButton } from '../ui/ClassicButton';
import { ClassicAccountKindIcon, ClassicCategoryIcon } from '../ui/ClassicIcons';

/**
 * Desktop-faithful Ledger Classic Mobile `Razão` screen:
 * 6-KPI accounting strip, collapsible Plano de Contas filter, dense register rows
 * with running balance + category icons, Projeção Trimestral, and Concentração & Categorias.
 */
export function ClassicRazaoScreen({
  p,
  onNewTx,
  onTransfer,
  onOpenConsultas,
  onEditTx,
  onDeleteTx,
}: {
  p: ClassicPalette;
  onNewTx: () => void;
  onTransfer: () => void;
  onOpenConsultas: () => void;
  onEditTx: (tx: FinanceTransaction) => void;
  onDeleteTx: (tx: FinanceTransaction) => void;
}) {
  const { refresh } = useSaldo();
  const sync = useDriveSync();
  const { overviews, totals: cash } = useCashAccounts();
  const { summaries: cards, totals: cardTotals } = useCreditCards();
  const {
    projections,
    concentration,
    availableBalanceForMonthCents,
    projectedAfterCardsCents,
  } = useAnalytics(4);
  const ledger = useLedgerRegister();
  const [showAccountsTree, setShowAccountsTree] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      if (sync.enabled) await sync.syncNow();
      await refresh();
    } finally {
      setRefreshing(false);
    }
  };

  const netMonthCents = cash.totalMonthIncomeCents - cash.totalMonthExpenseCents;
  const marginPct =
    cash.totalMonthIncomeCents > 0
      ? ((netMonthCents / cash.totalMonthIncomeCents) * 100).toFixed(1).replace('.', ',')
      : '0,0';

  const selectedAccName = ledger.selectedAccountId
    ? ledger.accountById.get(ledger.selectedAccountId)?.name ?? 'Conta'
    : 'Todas as contas';

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: p.bg }}
      keyboardShouldPersistTaps="handled"
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => void handleRefresh()}
          tintColor={p.accentBg}
          colors={[p.accentBg]}
        />
      }
    >
      {/* 2x3 Accounting KPI Strip matching Desktop Classic */}
      <View style={[styles.kpiWrap, { backgroundColor: p.rowEven, borderBottomColor: p.border }]}>
        <View style={[styles.kpiRow, { borderBottomColor: p.grid }]}>
          <View style={[styles.kpiCell, { borderRightColor: p.grid }]}>
            <Text style={[styles.kpiLabel, { color: p.muted }]}>
              {cash.isFutureMonth ? 'SALDO PREVISTO' : 'SALDO DISPONÍVEL'}
            </Text>
            <Text numberOfLines={1} style={[styles.kpiVal, { color: availableBalanceForMonthCents < 0 ? p.red : p.ink }]}>
              {formatBRL(availableBalanceForMonthCents)}
            </Text>
            <Text style={[styles.kpiSub, { color: p.muted }]}>{overviews.length} contas ativas</Text>
          </View>
          <View style={[styles.kpiCell, { borderRightColor: p.grid }]}>
            <Text style={[styles.kpiLabel, { color: p.muted }]}>ENTRADAS</Text>
            <Text numberOfLines={1} style={[styles.kpiVal, { color: p.green }]}>
              +{formatBRL(cash.totalMonthIncomeCents)}
            </Text>
            <Text style={[styles.kpiSub, { color: p.muted }]}>Receitas do mês</Text>
          </View>
          <View style={styles.kpiCell}>
            <Text style={[styles.kpiLabel, { color: p.muted }]}>SAÍDAS</Text>
            <Text numberOfLines={1} style={[styles.kpiVal, { color: p.red }]}>
              -{formatBRL(cash.totalMonthExpenseCents)}
            </Text>
            <Text style={[styles.kpiSub, { color: p.muted }]}>
              {formatBRL(cash.plannedOutflowCents)} a pagar
            </Text>
          </View>
        </View>
        <View style={styles.kpiRow}>
          <View style={[styles.kpiCell, { borderRightColor: p.grid }]}>
            <Text style={[styles.kpiLabel, { color: p.muted }]}>FATURAS ABERTAS</Text>
            <Text numberOfLines={1} style={[styles.kpiVal, { color: cardTotals.totalOpenInvoicesCents > 0 ? p.red : p.ink }]}>
              {formatBRL(cardTotals.totalOpenInvoicesCents)}
            </Text>
            <Text style={[styles.kpiSub, { color: p.muted }]}>
              {cards.length} cartões · {Math.round(cardTotals.usageRatio * 100)}% limite
            </Text>
          </View>
          <View style={[styles.kpiCell, { borderRightColor: p.grid }]}>
            <Text style={[styles.kpiLabel, { color: p.muted }]}>RESULTADO LÍQUIDO</Text>
            <Text numberOfLines={1} style={[styles.kpiVal, { color: netMonthCents >= 0 ? p.green : p.red }]}>
              {netMonthCents >= 0 ? '+' : ''}{formatBRL(netMonthCents)}
            </Text>
            <Text style={[styles.kpiSub, { color: p.muted }]}>Margem {marginPct}%</Text>
          </View>
          <View style={styles.kpiCell}>
            <Text style={[styles.kpiLabel, { color: p.muted }]}>PROJETADO FIM MÊS</Text>
            <Text numberOfLines={1} style={[styles.kpiVal, { color: projectedAfterCardsCents < 0 ? p.red : p.blue }]}>
              {formatBRL(projectedAfterCardsCents)}
            </Text>
            <Text style={[styles.kpiSub, { color: p.muted }]}>Após pend. + faturas</Text>
          </View>
        </View>
      </View>

      {/* Action & Filter Toolbar */}
      <View style={[styles.toolbar, { backgroundColor: p.toolbar, borderBottomColor: p.border }]}>
        <View style={styles.toolbarActions}>
          <ClassicButton
            p={p}
            label="Plano de Contas"
            icon={<FolderTree size={13} color={showAccountsTree ? p.accentInk : p.ink} />}
            primary={showAccountsTree || Boolean(ledger.selectedAccountId)}
            compact
            onPress={() => setShowAccountsTree((v) => !v)}
          />
          <ClassicButton
            p={p}
            label="Transferir"
            icon={<ArrowLeftRight size={13} color={p.ink} />}
            compact
            disabled={overviews.length < 2}
            onPress={onTransfer}
          />
          <ClassicButton
            p={p}
            label="Comando"
            icon={<Terminal size={13} color={p.ink} />}
            compact
            onPress={onOpenConsultas}
          />
        </View>
        <View style={styles.searchRow}>
          <View style={[styles.searchBox, { backgroundColor: p.bg, borderColor: p.border }]}>
            <Search size={13} color={p.muted} />
            <TextInput
              value={ledger.query}
              onChangeText={ledger.setQuery}
              placeholder="Filtrar descrição, categoria..."
              placeholderTextColor={p.muted}
              style={[styles.searchInput, { color: p.ink }]}
            />
          </View>
          <ClassicButton
            p={p}
            label={
              ledger.statusFilter === 'all'
                ? 'Status: Todos'
                : ledger.statusFilter === 'pending'
                  ? 'Pend.'
                  : 'Pagos'
            }
            compact
            onPress={() =>
              ledger.setStatusFilter(
                ledger.statusFilter === 'all'
                  ? 'pending'
                  : ledger.statusFilter === 'pending'
                    ? 'paid'
                    : 'all',
              )
            }
          />
        </View>
      </View>

      {/* Collapsible Plano de Contas (mirroring Desktop Classic left pane) */}
      {showAccountsTree ? (
        <View style={[styles.treePanel, { backgroundColor: p.rowOdd, borderBottomColor: p.border }]}>
          <Pressable
            onPress={() => ledger.setSelectedAccountId(null)}
            style={[
              styles.treeItem,
              {
                backgroundColor: ledger.selectedAccountId === null ? `${p.accentBg}18` : 'transparent',
                borderBottomColor: p.grid,
              },
            ]}
          >
            <Text style={{ fontSize: 12, fontWeight: '800', color: p.ink }}>Todas as contas</Text>
            <Text style={{ fontSize: 12, fontWeight: '800', color: p.ink }}>
              {formatBRL(availableBalanceForMonthCents)}
            </Text>
          </Pressable>
          {overviews.map((o) => {
            const bal = cash.isFutureMonth ? o.projectedBalanceCents : o.currentBalanceCents;
            const active = ledger.selectedAccountId === o.account.id;
            return (
              <Pressable
                key={o.account.id}
                onPress={() => ledger.setSelectedAccountId(active ? null : o.account.id)}
                style={[
                  styles.treeItem,
                  { backgroundColor: active ? `${p.accentBg}18` : 'transparent', borderBottomColor: p.grid },
                ]}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <ClassicAccountKindIcon kind={o.account.kind} size={13} color={p.muted} />
                  <Text style={{ fontSize: 12, fontWeight: active ? '800' : '600', color: p.ink }}>
                    {o.account.name}
                  </Text>
                </View>
                <Text style={{ fontSize: 12, fontWeight: '700', color: bal < 0 ? p.red : p.ink }}>
                  {formatNumericBRL(bal)}
                </Text>
              </Pressable>
            );
          })}
          {cards.map((c) => {
            const active = ledger.selectedAccountId === c.card.id;
            return (
              <Pressable
                key={c.card.id}
                onPress={() => ledger.setSelectedAccountId(active ? null : c.card.id)}
                style={[
                  styles.treeItem,
                  { backgroundColor: active ? `${p.accentBg}18` : 'transparent', borderBottomColor: p.grid },
                ]}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <ClassicAccountKindIcon kind="card" size={13} color={p.muted} />
                  <Text style={{ fontSize: 12, fontWeight: active ? '800' : '600', color: p.ink }}>
                    {c.card.name}{c.card.lastFourDigits ? ` ••${c.card.lastFourDigits}` : ''}
                  </Text>
                </View>
                <Text style={{ fontSize: 12, fontWeight: '700', color: c.remainingCents > 0 ? p.red : p.muted }}>
                  -{formatNumericBRL(c.remainingCents)}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ) : null}

      {/* Section Header */}
      <Pressable
        onPress={() => setShowAccountsTree((v) => !v)}
        style={[styles.sectionHead, { backgroundColor: p.head, borderBottomColor: p.border }]}
      >
        <Text style={[styles.sectionTitle, { color: p.ink }]}>
          RAZÃO DE LANÇAMENTOS ({ledger.runningRows.length}) · {selectedAccName}
        </Text>
        {showAccountsTree ? <ChevronUp size={14} color={p.muted} /> : <ChevronDown size={14} color={p.muted} />}
      </Pressable>

      {/* Register Rows */}
      {ledger.runningRows.length === 0 ? (
        <View style={[styles.empty, { borderBottomColor: p.border }]}>
          <Text style={{ color: p.muted, fontSize: 13 }}>Nenhum lançamento neste mês.</Text>
          <ClassicButton
            p={p}
            label="Novo lançamento"
            icon={<Plus size={14} color={p.accentInk} />}
            primary
            compact
            onPress={onNewTx}
          />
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
                    backgroundColor: paid ? `${p.green}16` : `${p.amber}16`,
                  },
                ]}
              >
                <Text style={{ color: paid ? p.green : p.amber, fontSize: 9.5, fontWeight: '800' }}>
                  {paid ? 'PAGO' : tx.projected ? 'PREV' : 'PEND'}
                </Text>
              </Pressable>
              <View style={[styles.catIconBox, { backgroundColor: p.head, borderColor: p.grid }]}>
                <ClassicCategoryIcon category={tx.category} size={13} color={p.muted} />
              </View>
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
              <View style={styles.rowActions}>
                <Pressable onPress={() => onEditTx(tx)} style={styles.iconAction}>
                  <Pencil size={13} color={p.muted} />
                </Pressable>
                <Pressable onPress={() => onDeleteTx(tx)} style={styles.iconAction}>
                  <Trash2 size={13} color={p.muted} />
                </Pressable>
              </View>
            </Pressable>
          );
        })
      )}

      {/* Bottom Desktop Classic Parity Tables: Projeção Trimestral + Concentração */}
      <View style={[styles.sectionHead, { backgroundColor: p.head, borderTopWidth: 1, borderTopColor: p.border, borderBottomColor: p.border, marginTop: 12 }]}>
        <Text style={[styles.sectionTitle, { color: p.ink }]}>PROJEÇÃO TRIMESTRAL (4 MESES)</Text>
      </View>
      <View style={[styles.tableHeadRow, { backgroundColor: p.rowOdd, borderBottomColor: p.border }]}>
        <Text style={[styles.th, { flex: 1.1, color: p.muted }]}>MÊS</Text>
        <Text style={[styles.th, styles.right, { flex: 1, color: p.muted }]}>ENTRADAS</Text>
        <Text style={[styles.th, styles.right, { flex: 1, color: p.muted }]}>SAÍDAS</Text>
        <Text style={[styles.th, styles.right, { flex: 1.1, color: p.muted }]}>SALDO FINAL</Text>
      </View>
      {projections.map((row, idx) => (
        <View
          key={row.monthKey}
          style={[
            styles.tableRow,
            { backgroundColor: idx % 2 === 1 ? p.rowOdd : p.rowEven, borderBottomColor: p.grid },
          ]}
        >
          <Text style={[styles.td, { flex: 1.1, fontWeight: '700', color: p.ink }]}>
            {formatShortMonthLabel(row.monthKey)}
          </Text>
          <Text style={[styles.td, styles.right, { flex: 1, color: p.green }]}>
            {formatNumericBRL(row.incomeCents)}
          </Text>
          <Text style={[styles.td, styles.right, { flex: 1, color: p.red }]}>
            {formatNumericBRL(row.expenseCents)}
          </Text>
          <Text style={[styles.td, styles.right, { flex: 1.1, fontWeight: '800', color: row.endBalanceCents >= 0 ? p.blue : p.red }]}>
            {formatNumericBRL(row.endBalanceCents)}
          </Text>
        </View>
      ))}

      <View style={[styles.sectionHead, { backgroundColor: p.head, borderTopWidth: 1, borderTopColor: p.border, borderBottomColor: p.border, marginTop: 10 }]}>
        <Text style={[styles.sectionTitle, { color: p.ink }]}>CONCENTRAÇÃO & CATEGORIAS</Text>
        <Text style={{ fontSize: 11, fontWeight: '800', color: p.ink }}>
          Total: {formatBRL(concentration.totalExpenseCents)}
        </Text>
      </View>
      {concentration.buckets.map((b, idx) => (
        <View
          key={b.label}
          style={[
            styles.tableRow,
            { backgroundColor: idx % 2 === 1 ? p.rowOdd : p.rowEven, borderBottomColor: p.grid },
          ]}
        >
          <Text style={[styles.td, { flex: 1.8, color: p.ink }]}>{b.label}</Text>
          <Text style={[styles.td, styles.right, { flex: 0.4, color: p.muted }]}>{b.count}</Text>
          <Text style={[styles.td, styles.right, { flex: 1, color: p.ink }]}>{formatNumericBRL(b.totalCents)}</Text>
          <Text style={[styles.td, styles.right, { flex: 0.65, fontWeight: '800', color: p.blue }]}>
            {b.percent.toFixed(1)}%
          </Text>
        </View>
      ))}
      <View style={{ height: 18 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  kpiWrap: { borderBottomWidth: 1 },
  kpiRow: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: 'transparent' },
  kpiCell: { flex: 1, paddingHorizontal: 8, paddingVertical: 8, borderRightWidth: 1, borderRightColor: 'transparent' },
  kpiLabel: { fontSize: 9, fontWeight: '800', letterSpacing: 0.3 },
  kpiVal: { fontSize: 12.5, fontWeight: '800', marginTop: 2 },
  kpiSub: { fontSize: 9.5, marginTop: 2 },
  toolbar: { padding: 8, gap: 7, borderBottomWidth: 1 },
  toolbarActions: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  searchRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  searchBox: {
    flex: 1,
    height: 30,
    paddingHorizontal: 8,
    borderWidth: 1,
    borderRadius: 3,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  searchInput: { flex: 1, fontSize: 12, paddingVertical: 0 },
  treePanel: { borderBottomWidth: 1 },
  treeItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderBottomWidth: 1,
  },
  sectionHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderBottomWidth: 1,
  },
  sectionTitle: { fontSize: 10.5, fontWeight: '800', letterSpacing: 0.4 },
  empty: { padding: 28, alignItems: 'center', gap: 10, borderBottomWidth: 1 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 10,
    paddingVertical: 9,
    borderBottomWidth: 1,
  },
  badge: { paddingHorizontal: 5, paddingVertical: 2.5, borderRadius: 2, borderWidth: 1 },
  catIconBox: {
    width: 24,
    height: 24,
    borderRadius: 3,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { fontSize: 12.5, fontWeight: '700' },
  sub: { fontSize: 10.5, marginTop: 1.5 },
  amt: { fontSize: 12.5, fontWeight: '800' },
  running: { fontSize: 9.5, marginTop: 1 },
  rowActions: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  iconAction: { padding: 4 },
  tableHeadRow: {
    flexDirection: 'row',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderBottomWidth: 1,
  },
  tableRow: {
    flexDirection: 'row',
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderBottomWidth: 1,
  },
  th: { fontSize: 9.5, fontWeight: '800' },
  td: { fontSize: 11.5 },
  right: { textAlign: 'right' },
});
