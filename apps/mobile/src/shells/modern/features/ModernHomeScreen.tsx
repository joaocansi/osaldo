import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import {
  formatBRL,
  formatShortDate,
  formatShortMonthLabel,
  type FinanceAccount,
  type FinanceTransaction,
} from '@saldo/core';
import { resolveCardVisualTheme, type ModernPalette } from '@saldo/design-tokens';
import {
  useAnalytics,
  useCashAccounts,
  useCreditCards,
  useLedgerRegister,
  useSaldo,
} from '@saldo/shared-hooks';
import { ModernButton } from '../ui/ModernButton';
import { ModernCard } from '../ui/ModernCard';
import { ModernDayBadge } from '../ui/ModernDayBadge';
import { ModernMonthStepper } from '../ui/ModernMonthStepper';
import { ModernProgressBar } from '../ui/ModernProgressBar';

/** Modern Mobile `Início` Dashboard with Free-to-Spend Hero, 3m projection, upcoming bills, and accounts/cards drill-down. */
export function ModernHomeScreen({
  p,
  onSelectAccount,
  onEditTx,
  onOpenExtrato,
}: {
  p: ModernPalette;
  onSelectAccount: (acc: FinanceAccount) => void;
  onEditTx: (tx: FinanceTransaction) => void;
  onOpenExtrato: () => void;
}) {
  const { snapshot, month, setMonth } = useSaldo();
  const { overviews, totals: cash } = useCashAccounts();
  const { summaries: cards, totals: cardTotals } = useCreditCards();
  const { monthTransactions, togglePaid, accountById } = useLedgerRegister();
  const { projections, concentration, availableBalanceForMonthCents, projectedAfterCardsCents } = useAnalytics(3);

  const freeToSpend = projectedAfterCardsCents;
  const upcoming = monthTransactions.filter((t) => t.type === 'expense' && t.status !== 'paid').slice(0, 4);

  return (
    <ScrollView contentContainerStyle={styles.body}>
      <View style={styles.headerRow}>
        <Text style={[styles.greeting, { color: p.ink }]}>Olá, {snapshot.displayName ?? 'João'}</Text>
        <ModernMonthStepper p={p} month={month} onChange={setMonth} />
      </View>

      {/* Free-to-Spend Hero */}
      <View style={[styles.hero, { backgroundColor: p.heroBg, borderColor: p.border }]}>
        <Text style={{ color: '#94A3B8', fontSize: 13, fontWeight: '600' }}>Livre para gastar</Text>
        <Text style={{ color: p.heroInk, fontSize: 30, fontWeight: '800', marginTop: 6 }}>
          {formatBRL(freeToSpend)}
        </Text>
        <Text style={{ color: '#94A3B8', fontSize: 11.5, marginTop: 8 }}>
          {cash.isFutureMonth ? 'Saldo previsto' : 'Contas'} {formatBRL(availableBalanceForMonthCents)} – Pendentes {formatBRL(cash.plannedOutflowCents)} – Faturas {formatBRL(cardTotals.totalOpenInvoicesCents)}
        </Text>
      </View>

      {/* Income / Expense Pair */}
      <View style={styles.row2}>
        <ModernCard p={p} style={{ flex: 1 }}>
          <Text style={{ fontSize: 12, color: p.muted, fontWeight: '600' }}>Entradas</Text>
          <Text style={{ fontSize: 19, fontWeight: '800', color: p.green, marginTop: 4 }}>{formatBRL(cash.totalMonthIncomeCents)}</Text>
        </ModernCard>
        <ModernCard p={p} style={{ flex: 1 }}>
          <Text style={{ fontSize: 12, color: p.muted, fontWeight: '600' }}>Saídas</Text>
          <Text style={{ fontSize: 19, fontWeight: '800', color: p.red, marginTop: 4 }}>{formatBRL(cash.totalMonthExpenseCents)}</Text>
        </ModernCard>
      </View>

      {/* 3-Month Cash Projection */}
      <ModernCard p={p} style={{ gap: 10 }}>
        <Text style={[styles.cardTitle, { color: p.ink }]}>Evolução do caixa (3 meses)</Text>
        <View style={styles.row3}>
          {projections.map((row) => (
            <View key={row.monthKey} style={{ flex: 1 }}>
              <Text style={{ fontSize: 11.5, color: p.muted }}>{formatShortMonthLabel(row.monthKey)}</Text>
              <Text style={{ fontSize: 13.5, fontWeight: '800', color: row.endBalanceCents >= 0 ? p.green : p.red, marginTop: 2 }}>
                {formatBRL(row.endBalanceCents)}
              </Text>
            </View>
          ))}
        </View>
      </ModernCard>

      {/* Upcoming Bills */}
      {upcoming.length > 0 ? (
        <ModernCard p={p} style={{ gap: 10 }}>
          <Text style={[styles.cardTitle, { color: p.ink }]}>Próximos vencimentos</Text>
          {upcoming.map((tx) => (
            <View key={tx.id} style={[styles.lineItem, { borderBottomColor: p.border }]}>
              <ModernDayBadge p={p} day={Number(tx.dueDate.slice(8, 10))} />
              <View style={{ flex: 1 }}>
                <Text numberOfLines={1} style={{ fontSize: 13.5, fontWeight: '700', color: p.ink }}>{tx.name}</Text>
                <Text style={{ fontSize: 11.5, color: p.muted }}>{accountById.get(tx.accountId)?.name ?? 'Conta'}</Text>
              </View>
              <Text style={{ fontSize: 13, fontWeight: '700', color: p.ink }}>{formatBRL(tx.amountCents)}</Text>
              <ModernButton p={p} label="Pagar" compact onPress={() => void togglePaid(tx)} />
            </View>
          ))}
        </ModernCard>
      ) : null}

      {/* Accounts & Cards Snapshot */}
      <ModernCard p={p} style={{ gap: 10 }}>
        <Text style={[styles.cardTitle, { color: p.ink }]}>Contas e cartões</Text>
        {overviews.map((o) => {
          const displayBal = cash.isFutureMonth ? o.projectedBalanceCents : o.currentBalanceCents;
          return (
            <Pressable key={o.account.id} onPress={() => onSelectAccount(o.account)} style={[styles.lineItem, { borderBottomColor: p.border }]}>
              <View style={[styles.dot, { backgroundColor: resolveCardVisualTheme(o.account.name).swatch }]} />
              <Text style={{ flex: 1, fontSize: 13.5, fontWeight: '600', color: p.ink }}>{o.account.name}</Text>
              <Text style={{ fontSize: 13.5, fontWeight: '800', color: displayBal < 0 ? p.red : p.ink }}>
                {formatBRL(displayBal)}
              </Text>
            </Pressable>
          );
        })}
        {cards.map((c) => {
          const theme = resolveCardVisualTheme(c.card.name, c.card.cardStyle);
          return (
            <Pressable key={c.card.id} onPress={() => onSelectAccount(c.card)} style={[styles.cardMini, { borderBottomColor: p.border }]}>
              <View style={styles.rowBetween}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <View style={[styles.dot, { backgroundColor: theme.swatch }]} />
                  <Text style={{ fontSize: 13.5, fontWeight: '700', color: p.ink }}>{c.card.name}</Text>
                </View>
                <Text style={{ fontSize: 13.5, fontWeight: '800', color: p.red }}>{formatBRL(c.remainingCents)}</Text>
              </View>
              <ModernProgressBar p={p} ratio={c.usageRatio} color={c.usageRatio >= 0.85 ? p.red : p.blue} />
            </Pressable>
          );
        })}
      </ModernCard>

      {/* Recent Transactions */}
      <ModernCard p={p} style={{ gap: 10 }}>
        <View style={styles.rowBetween}>
          <Text style={[styles.cardTitle, { color: p.ink }]}>Transações recentes</Text>
          <Pressable onPress={onOpenExtrato}>
            <Text style={{ color: p.blue, fontSize: 12.5, fontWeight: '700' }}>Ver todas</Text>
          </Pressable>
        </View>
        {monthTransactions.slice(0, 5).map((tx) => (
          <Pressable key={tx.id} onPress={() => onEditTx(tx)} style={[styles.lineItem, { borderBottomColor: p.border }]}>
            <View style={{ flex: 1 }}>
              <Text numberOfLines={1} style={{ fontSize: 13.5, fontWeight: '600', color: p.ink }}>{tx.name}</Text>
              <Text style={{ fontSize: 11.5, color: p.muted }}>{tx.category} · {formatShortDate(tx.date)}</Text>
            </View>
            <Text style={{ fontSize: 13.5, fontWeight: '800', color: tx.type === 'income' ? p.green : p.red }}>
              {tx.type === 'income' ? '+' : '-'}{formatBRL(tx.amountCents)}
            </Text>
          </Pressable>
        ))}
      </ModernCard>

      {/* Top Categories */}
      {concentration.topCategories.length > 0 ? (
        <ModernCard p={p} style={{ gap: 10 }}>
          <View style={styles.rowBetween}>
            <Text style={[styles.cardTitle, { color: p.ink }]}>Gastos por categoria</Text>
            <Text style={{ fontSize: 13, fontWeight: '800', color: p.ink }}>{formatBRL(concentration.totalExpenseCents)}</Text>
          </View>
          {concentration.topCategories.slice(0, 5).map((c) => (
            <View key={c.category} style={{ gap: 4 }}>
              <View style={styles.rowBetween}>
                <Text style={{ fontSize: 12.5, fontWeight: '600', color: p.ink }}>{c.category}</Text>
                <Text style={{ fontSize: 12, fontWeight: '700', color: p.muted }}>
                  {formatBRL(c.totalCents)} ({c.percent.toFixed(0)}%)
                </Text>
              </View>
              <ModernProgressBar p={p} ratio={c.percent / 100} color={p.blue} />
            </View>
          ))}
        </ModernCard>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  body: { padding: 16, gap: 14, paddingBottom: 28 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  greeting: { fontSize: 17, fontWeight: '800' },
  hero: { borderRadius: 18, padding: 20, borderWidth: 1 },
  row2: { flexDirection: 'row', gap: 12 },
  row3: { flexDirection: 'row', gap: 10 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardTitle: { fontSize: 15, fontWeight: '800' },
  lineItem: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingBottom: 10, borderBottomWidth: 1 },
  cardMini: { gap: 6, paddingBottom: 10, borderBottomWidth: 1 },
  dot: { width: 8, height: 8, borderRadius: 4 },
});
