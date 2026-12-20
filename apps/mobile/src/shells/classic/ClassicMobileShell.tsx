import { useState } from 'react';
import {
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  addMonthsToKey,
  formatBRL,
  formatMonthLabel,
  formatShortDate,
} from '@saldo/core';
import {
  classicDarkPalette,
  classicLightPalette,
} from '@saldo/design-tokens';
import {
  useBudgets,
  useCashAccounts,
  useCreditCards,
  useFixedAndInstallments,
  useLedgerRegister,
  useSaldo,
} from '@saldo/shared-hooks';

type MobileClassicTab = 'ledger' | 'accounts' | 'cards' | 'fixed' | 'settings';

/**
 * Isolated Ledger Classic Mobile Shell (React Native).
 * Utilitarian dense list layout sharing 100% of `@saldo/core` state and Drive sync.
 */
export function ClassicMobileShell() {
  const { snapshot, store, month, setMonth } = useSaldo();
  const { overviews, totals: cash } = useCashAccounts();
  const { summaries: cards, totals: cardTotals } = useCreditCards();
  const { runningRows, togglePaid } = useLedgerRegister();
  const fixed = useFixedAndInstallments();
  const budgets = useBudgets();

  const [tab, setTab] = useState<MobileClassicTab>('ledger');
  const p = snapshot.appearance.themeMode === 'dark' ? classicDarkPalette : classicLightPalette;

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: p.canvas }]}>
      <View style={[styles.header, { backgroundColor: p.chrome, borderBottomColor: p.border }]}>
        <Text style={[styles.brand, { color: p.ink }]}>Saldo · Classic</Text>
        <View style={styles.stepper}>
          <Pressable onPress={() => setMonth(addMonthsToKey(month, -1))} style={[styles.stepBtn, { borderColor: p.border, backgroundColor: p.bg }]}>
            <Text style={{ color: p.ink, fontWeight: '700' }}>‹</Text>
          </Pressable>
          <Text style={[styles.monthText, { color: p.ink }]}>{formatMonthLabel(month)}</Text>
          <Pressable onPress={() => setMonth(addMonthsToKey(month, 1))} style={[styles.stepBtn, { borderColor: p.border, backgroundColor: p.bg }]}>
            <Text style={{ color: p.ink, fontWeight: '700' }}>›</Text>
          </Pressable>
        </View>
      </View>

      <View style={[styles.kpiStrip, { backgroundColor: p.bg, borderBottomColor: p.border }]}>
        <View style={styles.kpiCell}>
          <Text style={[styles.kpiLabel, { color: p.muted }]}>SALDO</Text>
          <Text style={[styles.kpiVal, { color: p.ink }]}>{formatBRL(cash.balanceCents)}</Text>
        </View>
        <View style={styles.kpiCell}>
          <Text style={[styles.kpiLabel, { color: p.muted }]}>FATURAS</Text>
          <Text style={[styles.kpiVal, { color: p.red }]}>{formatBRL(cardTotals.totalOpenInvoicesCents)}</Text>
        </View>
      </View>

      <ScrollView style={{ flex: 1, backgroundColor: p.bg }}>
        {tab === 'ledger' &&
          runningRows.map(({ tx }) => (
            <Pressable
              key={tx.id}
              onPress={() => void togglePaid(tx.id)}
              style={[styles.row, { borderBottomColor: p.grid }]}
            >
              <View style={{ flex: 1 }}>
                <Text style={[styles.rowTitle, { color: p.ink }]}>{tx.name}</Text>
                <Text style={[styles.rowSub, { color: p.muted }]}>
                  {formatShortDate(tx.date, true)} · {tx.category} · {tx.status === 'paid' ? 'PAGO' : 'PEND'}
                </Text>
              </View>
              <Text style={[styles.rowAmt, { color: tx.type === 'income' ? p.green : p.red }]}>
                {tx.type === 'income' ? '+' : '-'}{formatBRL(tx.amountCents)}
              </Text>
            </Pressable>
          ))}

        {tab === 'accounts' &&
          overviews.map((o) => (
            <View key={o.account.id} style={[styles.row, { borderBottomColor: p.grid }]}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.rowTitle, { color: p.ink }]}>{o.account.name}</Text>
                <Text style={[styles.rowSub, { color: p.muted }]}>Projetado: {formatBRL(o.projectedBalanceCents)}</Text>
              </View>
              <Text style={[styles.rowAmt, { color: p.ink }]}>{formatBRL(o.currentBalanceCents)}</Text>
            </View>
          ))}

        {tab === 'cards' &&
          cards.map((c) => (
            <View key={c.card.id} style={[styles.row, { borderBottomColor: p.grid }]}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.rowTitle, { color: p.ink }]}>
                  {c.card.name}{c.card.lastFourDigits ? ` ••${c.card.lastFourDigits}` : ''}
                </Text>
                <Text style={[styles.rowSub, { color: p.muted }]}>
                  Disp. {formatBRL(c.availableLimitCents)} · {Math.round(c.usageRatio * 100)}% uso
                </Text>
              </View>
              <Text style={[styles.rowAmt, { color: p.red }]}>{formatBRL(c.remainingCents)}</Text>
            </View>
          ))}

        {tab === 'fixed' && (
          <>
            <View style={[styles.sectionHead, { backgroundColor: p.head }]}>
              <Text style={[styles.kpiLabel, { color: p.muted }]}>FIXOS ({fixed.items.length}) · {formatBRL(fixed.totalCommittedCents)}</Text>
            </View>
            {fixed.items.map((tx) => (
              <View key={tx.id} style={[styles.row, { borderBottomColor: p.grid }]}>
                <Text style={[styles.rowTitle, { color: p.ink, flex: 1 }]}>{tx.name}</Text>
                <Text style={[styles.rowAmt, { color: p.red }]}>-{formatBRL(tx.amountCents)}</Text>
              </View>
            ))}
            <View style={[styles.sectionHead, { backgroundColor: p.head }]}>
              <Text style={[styles.kpiLabel, { color: p.muted }]}>ORÇAMENTOS ({budgets.statuses.length})</Text>
            </View>
            {budgets.statuses.map((b) => (
              <View key={b.budget.id} style={[styles.row, { borderBottomColor: p.grid }]}>
                <Text style={[styles.rowTitle, { color: p.ink, flex: 1 }]}>{b.budget.category}</Text>
                <Text style={[styles.rowAmt, { color: b.status === 'exceeded' ? p.red : p.green }]}>{b.usagePercent}%</Text>
              </View>
            ))}
          </>
        )}

        {tab === 'settings' && (
          <View style={{ padding: 14, gap: 10 }}>
            <Pressable
              onPress={() => void store.updateAppearance({ mobileUiStyle: 'modern' })}
              style={[styles.actionBtn, { backgroundColor: p.accentBg }]}
            >
              <Text style={{ color: p.accentInk, fontWeight: '700' }}>Alternar para Interface Moderna</Text>
            </Pressable>
            <Pressable
              onPress={() => void store.updateAppearance({ themeMode: p.dark ? 'light' : 'dark' })}
              style={[styles.actionBtn, { backgroundColor: p.bg, borderWidth: 1, borderColor: p.border }]}
            >
              <Text style={{ color: p.ink, fontWeight: '600' }}>Alternar Tema ({p.dark ? 'Escuro' : 'Claro'})</Text>
            </Pressable>
          </View>
        )}
      </ScrollView>

      <View style={[styles.tabBar, { backgroundColor: p.chrome, borderTopColor: p.border }]}>
        {(
          [
            ['ledger', 'Razão'],
            ['accounts', 'Contas'],
            ['cards', 'Cartões'],
            ['fixed', 'Fixos'],
            ['settings', 'Config.'],
          ] as const
        ).map(([id, label]) => (
          <Pressable key={id} onPress={() => setTab(id)} style={styles.tabItem}>
            <Text style={{ fontSize: 11.5, fontWeight: tab === id ? '700' : '500', color: tab === id ? p.blue : p.muted }}>
              {label}
            </Text>
          </Pressable>
        ))}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 12, borderBottomWidth: 1 },
  brand: { fontSize: 15, fontWeight: '800' },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  stepBtn: { width: 28, height: 28, borderRadius: 3, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  monthText: { fontSize: 12, fontWeight: '700' },
  kpiStrip: { flexDirection: 'row', padding: 12, borderBottomWidth: 1, gap: 12 },
  kpiCell: { flex: 1 },
  kpiLabel: { fontSize: 10, fontWeight: '700' },
  kpiVal: { fontSize: 15, fontWeight: '800', marginTop: 2 },
  sectionHead: { paddingHorizontal: 14, paddingVertical: 6 },
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 11, borderBottomWidth: 1 },
  rowTitle: { fontSize: 13, fontWeight: '600' },
  rowSub: { fontSize: 11, marginTop: 2 },
  rowAmt: { fontSize: 13, fontWeight: '700' },
  actionBtn: { height: 42, borderRadius: 3, alignItems: 'center', justifyContent: 'center' },
  tabBar: { flexDirection: 'row', borderTopWidth: 1, paddingVertical: 10 },
  tabItem: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
