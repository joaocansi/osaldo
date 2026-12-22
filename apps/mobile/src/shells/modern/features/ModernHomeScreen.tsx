import { useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ArrowRight, CreditCard } from 'lucide-react-native';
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
  useDriveSync,
  useLedgerRegister,
  useSaldo,
} from '@saldo/shared-hooks';
import { ModernButton } from '../ui/ModernButton';
import { ModernCard } from '../ui/ModernCard';
import { ModernCashEvolutionChart } from '../ui/ModernCashEvolutionChart';
import { ModernAccountKindIcon, ModernCategoryIcon } from '../ui/ModernCategoryIcons';
import { ModernDayBadge } from '../ui/ModernDayBadge';
import { ModernProgressBar } from '../ui/ModernProgressBar';

/**
 * Desktop-faithful Modern Mobile `Início` Dashboard:
 * Obsidian Free-to-Spend Hero, Income/Expense pair, SVG Evolução do caixa area chart,
 * Contas e cartões with bank icons & card bars, Próximos vencimentos with DayBadge + Pagar,
 * Transações recentes with category badges, and Gastos por categoria.
 */
export function ModernHomeScreen({
  p,
  onSelectAccount,
  onEditTx,
  onOpenExtrato,
  onOpenFixed,
}: {
  p: ModernPalette;
  onSelectAccount: (acc: FinanceAccount) => void;
  onEditTx: (tx: FinanceTransaction) => void;
  onOpenExtrato: () => void;
  onOpenFixed: () => void;
}) {
  const { snapshot, refresh } = useSaldo();
  const sync = useDriveSync();
  const { overviews, totals: cash } = useCashAccounts();
  const { summaries: cards, totals: cardTotals } = useCreditCards();
  const { monthTransactions, togglePaid, accountById } = useLedgerRegister();
  const {
    projections,
    concentration,
    availableBalanceForMonthCents,
    projectedAfterCardsCents,
  } = useAnalytics(3);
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

  const freeToSpend = projectedAfterCardsCents;
  const upcoming = monthTransactions
    .filter((t) => t.type === 'expense' && t.status !== 'paid')
    .slice(0, 4);

  return (
    <ScrollView
      contentContainerStyle={styles.body}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => void handleRefresh()}
          tintColor={p.blue}
          colors={[p.blue]}
        />
      }
    >
      <Text style={[styles.greeting, { color: p.muted }]}>
        Olá, <Text style={{ color: p.ink, fontWeight: '800' }}>{snapshot.displayName ?? 'João'}</Text>
      </Text>

      {/* Dark Obsidian Free-to-Spend Hero Card */}
      <View style={[styles.hero, { backgroundColor: p.heroBg, borderColor: p.border }]}>
        <Text style={{ color: 'rgba(255,255,255,0.72)', fontSize: 13, fontWeight: '600' }}>
          Livre para gastar
        </Text>
        <Text style={{ color: p.heroInk, fontSize: 31, fontWeight: '800', letterSpacing: -0.8, marginTop: 6 }}>
          {formatBRL(freeToSpend)}
        </Text>
        <Text style={{ color: 'rgba(255,255,255,0.65)', fontSize: 11.5, marginTop: 10, lineHeight: 16 }}>
          {cash.isFutureMonth ? 'Saldo previsto' : 'Contas'} {formatBRL(availableBalanceForMonthCents)}
          {cash.plannedInflowCents > 0 ? ` + Prev. entradas ${formatBRL(cash.plannedInflowCents)}` : ''}
          {' '}– Pendentes {formatBRL(cash.plannedOutflowCents)} – Faturas {formatBRL(cardTotals.totalOpenInvoicesCents)}
        </Text>
      </View>

      {/* Entradas & Saídas KPI Pair */}
      <View style={styles.row2}>
        <ModernCard p={p} style={{ flex: 1, padding: 16 }}>
          <Text style={{ fontSize: 12.5, color: p.muted, fontWeight: '600' }}>Entradas</Text>
          <Text numberOfLines={1} style={{ fontSize: 20, fontWeight: '800', color: p.green, marginTop: 6 }}>
            {formatBRL(cash.totalMonthIncomeCents)}
          </Text>
          <Text style={{ fontSize: 11.5, color: p.muted, marginTop: 4 }}>no mês</Text>
        </ModernCard>
        <ModernCard p={p} style={{ flex: 1, padding: 16 }}>
          <Text style={{ fontSize: 12.5, color: p.muted, fontWeight: '600' }}>Saídas</Text>
          <Text numberOfLines={1} style={{ fontSize: 20, fontWeight: '800', color: p.red, marginTop: 6 }}>
            {formatBRL(cash.totalMonthExpenseCents)}
          </Text>
          <Text style={{ fontSize: 11.5, color: p.muted, marginTop: 4 }}>no mês</Text>
        </ModernCard>
      </View>

      {/* Evolução do caixa — Real SVG Area Chart */}
      <ModernCard p={p} style={{ gap: 12 }}>
        <View style={styles.rowBetween}>
          <Text style={[styles.cardTitle, { color: p.ink }]}>Evolução do caixa</Text>
          <Text style={{ fontSize: 11.5, color: p.muted, fontWeight: '600' }}>Projeção 3m</Text>
        </View>
        <ModernCashEvolutionChart
          p={p}
          values={projections.map((x) => x.endBalanceCents)}
          labels={projections.map((x) => formatShortMonthLabel(x.monthKey).split(' ')[0] ?? '')}
        />
        <View style={[styles.row3, { paddingTop: 10, borderTopWidth: 1, borderTopColor: p.border }]}>
          {projections.map((row) => (
            <View key={row.monthKey} style={{ flex: 1 }}>
              <Text style={{ fontSize: 11, color: p.muted }}>{formatShortMonthLabel(row.monthKey)}</Text>
              <Text
                numberOfLines={1}
                style={{
                  fontSize: 12.5,
                  fontWeight: '800',
                  color: row.endBalanceCents >= 0 ? p.green : p.red,
                  marginTop: 2,
                }}
              >
                {formatBRL(row.endBalanceCents)}
              </Text>
            </View>
          ))}
        </View>
      </ModernCard>

      {/* Contas e cartões (matching Desktop Modern) */}
      <ModernCard p={p} style={{ gap: 10 }}>
        <Text style={[styles.cardTitle, { color: p.ink }]}>Contas e cartões</Text>
        {overviews.length === 0 && cards.length === 0 ? (
          <Text style={{ fontSize: 13, color: p.muted }}>Nenhuma conta ou cartão cadastrado ainda.</Text>
        ) : (
          <>
            {overviews.map((o) => {
              const displayBal = cash.isFutureMonth ? o.projectedBalanceCents : o.currentBalanceCents;
              return (
                <Pressable
                  key={o.account.id}
                  onPress={() => onSelectAccount(o.account)}
                  style={[styles.lineItem, { borderBottomColor: p.border }]}
                >
                  <View style={[styles.circleIcon, { backgroundColor: p.surfaceAlt }]}>
                    <ModernAccountKindIcon kind={o.account.kind} size={16} color={p.muted} />
                  </View>
                  <Text numberOfLines={1} style={{ flex: 1, fontSize: 14, fontWeight: '600', color: p.ink }}>
                    {o.account.name}
                  </Text>
                  <Text style={{ fontSize: 14, fontWeight: '800', color: displayBal < 0 ? p.red : p.ink }}>
                    {formatBRL(displayBal)}
                  </Text>
                </Pressable>
              );
            })}
            {cards.map((c) => {
              const theme = resolveCardVisualTheme(c.card.name, c.card.cardStyle);
              return (
                <Pressable
                  key={c.card.id}
                  onPress={() => onSelectAccount(c.card)}
                  style={[styles.cardMini, { borderBottomColor: p.border }]}
                >
                  <View style={styles.rowBetween}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
                      <View style={[styles.circleIcon, { backgroundColor: theme.swatch }]}>
                        <CreditCard size={15} color="#FFFFFF" />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text numberOfLines={1} style={{ fontSize: 14, fontWeight: '700', color: p.ink }}>
                          {c.card.name}
                        </Text>
                        <Text style={{ fontSize: 11, color: p.muted }}>
                          {c.card.cardBrand ?? 'cartão'}{c.card.lastFourDigits ? ` · •••• ${c.card.lastFourDigits}` : ''}
                        </Text>
                      </View>
                    </View>
                    <Text style={{ fontSize: 14, fontWeight: '800', color: c.remainingCents > 0 ? p.ink : p.muted }}>
                      {formatBRL(c.remainingCents)}
                    </Text>
                  </View>
                  <ModernProgressBar p={p} ratio={c.usageRatio} color={c.usageRatio >= 0.85 ? p.red : p.blue} />
                </Pressable>
              );
            })}
          </>
        )}
      </ModernCard>

      {/* Próximos vencimentos */}
      {upcoming.length > 0 ? (
        <ModernCard p={p} style={{ gap: 10 }}>
          <View style={styles.rowBetween}>
            <Text style={[styles.cardTitle, { color: p.ink }]}>Próximos vencimentos</Text>
            <Pressable onPress={onOpenFixed} style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
              <Text style={{ color: p.blue, fontSize: 12, fontWeight: '700' }}>Ver agenda</Text>
              <ArrowRight size={13} color={p.blue} />
            </Pressable>
          </View>
          {upcoming.map((tx) => (
            <View key={tx.id} style={[styles.lineItem, { borderBottomColor: p.border }]}>
              <ModernDayBadge p={p} day={Number(tx.dueDate.slice(8, 10))} />
              <View style={{ flex: 1 }}>
                <Text numberOfLines={1} style={{ fontSize: 13.5, fontWeight: '700', color: p.ink }}>
                  {tx.name}
                </Text>
                <Text numberOfLines={1} style={{ fontSize: 11.5, color: p.muted }}>
                  {accountById.get(tx.accountId)?.name ?? 'Conta removida'} · Pendente
                </Text>
              </View>
              <Text style={{ fontSize: 13, fontWeight: '800', color: p.ink }}>{formatBRL(tx.amountCents)}</Text>
              <ModernButton p={p} label="Pagar" compact onPress={() => void togglePaid(tx)} />
            </View>
          ))}
        </ModernCard>
      ) : null}

      {/* Transações recentes with Category Icons */}
      <ModernCard p={p} style={{ gap: 10 }}>
        <View style={styles.rowBetween}>
          <Text style={[styles.cardTitle, { color: p.ink }]}>Transações recentes</Text>
          <Pressable onPress={onOpenExtrato}>
            <Text style={{ color: p.blue, fontSize: 12.5, fontWeight: '700' }}>Ver todas</Text>
          </Pressable>
        </View>
        {monthTransactions.length === 0 ? (
          <Text style={{ fontSize: 13, color: p.muted }}>Nenhum lançamento registrado neste mês.</Text>
        ) : (
          monthTransactions.slice(0, 5).map((tx) => (
            <Pressable
              key={tx.id}
              onPress={() => onEditTx(tx)}
              style={[styles.lineItem, { borderBottomColor: p.border }]}
            >
              <View style={[styles.catBadge, { backgroundColor: p.surfaceAlt }]}>
                <ModernCategoryIcon category={tx.category} size={16} color={p.muted} />
              </View>
              <View style={{ flex: 1 }}>
                <Text numberOfLines={1} style={{ fontSize: 13.5, fontWeight: '700', color: p.ink }}>
                  {tx.name}
                </Text>
                <Text style={{ fontSize: 11.5, color: p.muted }}>
                  {tx.category} · {formatShortDate(tx.date)}
                </Text>
              </View>
              <Text style={{ fontSize: 13.5, fontWeight: '800', color: tx.type === 'income' ? p.green : p.red }}>
                {tx.type === 'income' ? '+ ' : '- '}{formatBRL(tx.amountCents)}
              </Text>
            </Pressable>
          ))
        )}
      </ModernCard>

      {/* Gastos por categoria */}
      {concentration.topCategories.length > 0 ? (
        <ModernCard p={p} style={{ gap: 12 }}>
          <View style={styles.rowBetween}>
            <Text style={[styles.cardTitle, { color: p.ink }]}>Gastos por categoria</Text>
            <Text style={{ fontSize: 13, fontWeight: '800', color: p.ink }}>
              {formatBRL(concentration.totalExpenseCents)}
            </Text>
          </View>
          {concentration.topCategories.slice(0, 5).map((c) => (
            <View key={c.category} style={{ gap: 6 }}>
              <View style={styles.rowBetween}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <View style={[styles.catBadgeSm, { backgroundColor: p.surfaceAlt }]}>
                    <ModernCategoryIcon category={c.category} size={13} color={p.muted} />
                  </View>
                  <Text style={{ fontSize: 13, fontWeight: '600', color: p.ink }}>{c.category}</Text>
                </View>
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
  body: { padding: 14, gap: 14, paddingBottom: 28 },
  greeting: { fontSize: 15, fontWeight: '500', paddingHorizontal: 2 },
  hero: { borderRadius: 18, padding: 20, borderWidth: 1 },
  row2: { flexDirection: 'row', gap: 12 },
  row3: { flexDirection: 'row', gap: 8 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  cardTitle: { fontSize: 15, fontWeight: '800' },
  lineItem: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingBottom: 10, borderBottomWidth: 1 },
  cardMini: { gap: 8, paddingBottom: 10, borderBottomWidth: 1 },
  circleIcon: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  catBadge: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  catBadgeSm: { width: 24, height: 24, borderRadius: 7, alignItems: 'center', justifyContent: 'center' },
});
