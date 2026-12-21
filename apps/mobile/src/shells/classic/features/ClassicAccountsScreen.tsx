import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ArrowLeftRight, ChevronRight, Plus } from 'lucide-react-native';
import {
  CASH_ACCOUNT_KIND_OPTIONS,
  accountKindLabel,
  formatBRL,
  type FinanceAccount,
} from '@saldo/core';
import type { ClassicPalette } from '@saldo/design-tokens';
import { useCashAccounts } from '@saldo/shared-hooks';
import { ClassicButton } from '../ui/ClassicButton';
import { ClassicAccountKindIcon } from '../ui/ClassicIcons';

/** Ledger Classic Mobile `Contas` screen with category icons, summary strip, and account detail navigation. */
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
  const displayTotal = totals.isFutureMonth ? totals.projectedCents : totals.balanceCents;

  return (
    <View style={{ flex: 1, backgroundColor: p.bg }}>
      <View style={[styles.kpiBar, { backgroundColor: p.rowEven, borderBottomColor: p.border }]}>
        <View style={[styles.kpiCell, { borderRightColor: p.grid }]}>
          <Text style={[styles.kpiLabel, { color: p.muted }]}>
            {totals.isFutureMonth ? 'SALDO PREVISTO' : 'SALDO ATUAL'}
          </Text>
          <Text style={[styles.kpiVal, { color: displayTotal < 0 ? p.red : p.ink }]}>
            {formatBRL(displayTotal)}
          </Text>
        </View>
        <View style={styles.kpiCell}>
          <Text style={[styles.kpiLabel, { color: p.muted }]}>PROJETADO FIM MÊS</Text>
          <Text style={[styles.kpiVal, { color: totals.projectedCents < 0 ? p.red : p.blue }]}>
            {formatBRL(totals.projectedCents)}
          </Text>
        </View>
      </View>

      <View style={[styles.toolbar, { backgroundColor: p.toolbar, borderBottomColor: p.border }]}>
        <ClassicButton
          p={p}
          label="Nova conta"
          icon={<Plus size={13} color={p.accentInk} />}
          primary
          compact
          onPress={onNewAccount}
        />
        <ClassicButton
          p={p}
          label="Transferir"
          icon={<ArrowLeftRight size={13} color={p.ink} />}
          compact
          disabled={overviews.length < 2}
          onPress={onTransfer}
        />
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={[styles.filterBar, { backgroundColor: p.head, borderBottomColor: p.border }]}
        contentContainerStyle={{ gap: 6, padding: 8 }}
      >
        <ClassicButton
          p={p}
          label={`Todas (${overviews.length})`}
          compact
          primary={filterKind === 'all'}
          onPress={() => setFilterKind('all')}
        />
        {Object.entries(CASH_ACCOUNT_KIND_OPTIONS).map(([k, lbl]) => {
          const active = filterKind === k;
          return (
            <ClassicButton
              key={k}
              p={p}
              label={lbl}
              icon={<ClassicAccountKindIcon kind={k} size={13} color={active ? p.accentInk : p.muted} />}
              compact
              primary={active}
              onPress={() => setFilterKind(k)}
            />
          );
        })}
      </ScrollView>

      <ScrollView style={{ flex: 1 }}>
        {filteredOverviews.length === 0 ? (
          <View style={styles.empty}>
            <Text style={{ color: p.muted, fontSize: 13 }}>Nenhuma conta cadastrada nesta categoria.</Text>
            <ClassicButton
              p={p}
              label="Nova conta"
              icon={<Plus size={13} color={p.accentInk} />}
              primary
              compact
              onPress={onNewAccount}
            />
          </View>
        ) : (
          filteredOverviews.map((o, idx) => {
            const bal = totals.isFutureMonth ? o.projectedBalanceCents : o.currentBalanceCents;
            return (
              <Pressable
                key={o.account.id}
                onPress={() => onOpenAccount(o.account)}
                style={[
                  styles.row,
                  { backgroundColor: idx % 2 === 1 ? p.rowOdd : p.rowEven, borderBottomColor: p.grid },
                ]}
              >
                <View style={[styles.iconBox, { backgroundColor: p.head, borderColor: p.border }]}>
                  <ClassicAccountKindIcon kind={o.account.kind} size={15} color={p.muted} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.title, { color: p.ink }]}>{o.account.name}</Text>
                  <Text style={[styles.sub, { color: p.muted }]}>
                    {accountKindLabel(o.account.kind)} · Projetado {formatBRL(o.projectedBalanceCents)}
                  </Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={[styles.amt, { color: bal < 0 ? p.red : p.ink }]}>
                    {formatBRL(bal)}
                  </Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 2 }}>
                    <Text style={{ fontSize: 10.5, color: p.blue, fontWeight: '700' }}>Extrato</Text>
                    <ChevronRight size={12} color={p.blue} />
                  </View>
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
  kpiCell: { flex: 1, paddingHorizontal: 10, paddingVertical: 8, borderRightWidth: 1, borderRightColor: 'transparent' },
  kpiLabel: { fontSize: 9.5, fontWeight: '800' },
  kpiVal: { fontSize: 14, fontWeight: '800', marginTop: 2 },
  toolbar: { flexDirection: 'row', alignItems: 'center', gap: 6, padding: 8, borderBottomWidth: 1 },
  filterBar: { maxHeight: 48, borderBottomWidth: 1 },
  empty: { padding: 32, alignItems: 'center', gap: 10 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12, paddingVertical: 11, borderBottomWidth: 1 },
  iconBox: { width: 32, height: 32, borderRadius: 3, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 13.5, fontWeight: '700' },
  sub: { fontSize: 11, marginTop: 2 },
  amt: { fontSize: 14, fontWeight: '800' },
});
