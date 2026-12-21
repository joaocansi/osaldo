import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import {
  accountKindLabel,
  formatBRL,
  formatMonthLabel,
  formatShortDate,
  type CardInvoiceSummary,
  type FinanceAccount,
  type FinanceTransaction,
} from '@saldo/core';
import { resolveCardVisualTheme, type ModernPalette } from '@saldo/design-tokens';
import {
  useCashAccounts,
  useCreditCards,
  useLedgerRegister,
  useSaldo,
} from '@saldo/shared-hooks';
import { ModernButton } from '../ui/ModernButton';
import { ModernCard } from '../ui/ModernCard';
import { ModernMonthStepper } from '../ui/ModernMonthStepper';
import { ModernProgressBar } from '../ui/ModernProgressBar';

/** Individual Account or Credit Card detail screen for Modern Mobile. */
export function ModernAccountDetailScreen({
  p,
  account,
  onBack,
  onEditAccount,
  onDeleteAccount,
  onNewTxForAccount,
  onEditTx,
  onDeleteTx,
  onPayInvoice,
}: {
  p: ModernPalette;
  account: FinanceAccount;
  onBack: () => void;
  onEditAccount: (acc: FinanceAccount) => void;
  onDeleteAccount: (id: string) => void;
  onNewTxForAccount: (acc: FinanceAccount) => void;
  onEditTx: (tx: FinanceTransaction) => void;
  onDeleteTx: (tx: FinanceTransaction) => void;
  onPayInvoice: (summary: CardInvoiceSummary) => void;
}) {
  const { month, setMonth } = useSaldo();
  const { overviews } = useCashAccounts();
  const { summaries } = useCreditCards();
  const { monthTransactions, togglePaid } = useLedgerRegister();

  const isCard = account.kind === 'card';
  const cashOverview = !isCard ? overviews.find((o) => o.account.id === account.id) : null;
  const cardSummary = isCard ? summaries.find((s) => s.card.id === account.id) : null;
  const theme = resolveCardVisualTheme(account.name, account.cardStyle);
  const movements = monthTransactions.filter(
    (t) => t.accountId === account.id || t.targetAccountId === account.id,
  );

  return (
    <ScrollView contentContainerStyle={styles.body}>
      <View style={styles.rowBetween}>
        <ModernButton p={p} label="← Voltar" compact onPress={onBack} />
        <ModernMonthStepper p={p} month={month} onChange={setMonth} />
      </View>

      {isCard && cardSummary ? (
        <View style={[styles.cardHero, { backgroundColor: theme.gradient[0] }]}>
          <View style={styles.rowBetween}>
            <View style={[styles.chip, { backgroundColor: theme.chip }]} />
            <Text style={{ color: '#FFFFFF', fontSize: 11.5, fontWeight: '800', opacity: 0.9 }}>
              {(account.cardBrand ?? 'CRÉDITO').toUpperCase()}
            </Text>
          </View>
          <Text style={{ color: '#FFFFFF', fontSize: 20, fontWeight: '800', marginTop: 14 }}>{account.name}</Text>
          <Text style={{ color: '#FFFFFF', fontSize: 12, opacity: 0.8 }}>
            Fecha dia {account.closingDay} · Vence dia {account.dueDay}
            {account.lastFourDigits ? ` · •••• ${account.lastFourDigits}` : ''}
          </Text>
          <View style={[styles.rowBetween, { marginTop: 14 }]}>
            <View>
              <Text style={{ color: '#FFFFFF', fontSize: 11, opacity: 0.78 }}>Em aberto</Text>
              <Text style={{ color: '#FFFFFF', fontSize: 20, fontWeight: '800' }}>{formatBRL(cardSummary.remainingCents)}</Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={{ color: '#FFFFFF', fontSize: 11, opacity: 0.78 }}>Disponível</Text>
              <Text style={{ color: '#FFFFFF', fontSize: 18, fontWeight: '800' }}>{formatBRL(cardSummary.availableLimitCents)}</Text>
            </View>
          </View>
          <View style={{ marginTop: 10 }}>
            <ModernProgressBar
              p={p}
              ratio={account.creditLimitCents > 0 ? cardSummary.remainingCents / account.creditLimitCents : 0}
              color="#FFFFFF"
            />
          </View>
        </View>
      ) : cashOverview ? (
        <ModernCard p={p} style={{ gap: 8 }}>
          <Text style={{ fontSize: 11.5, fontWeight: '700', color: p.muted }}>{accountKindLabel(account.kind).toUpperCase()}</Text>
          <Text style={{ fontSize: 20, fontWeight: '800', color: p.ink }}>{account.name}</Text>
          <Text style={{ fontSize: 26, fontWeight: '800', color: cashOverview.currentBalanceCents < 0 ? p.red : p.ink }}>
            {formatBRL(cashOverview.currentBalanceCents)}
          </Text>
          <View style={styles.rowBetween}>
            <Text style={{ fontSize: 12, color: p.green }}>+{formatBRL(cashOverview.monthIncomeCents)}</Text>
            <Text style={{ fontSize: 12, color: p.red }}>-{formatBRL(cashOverview.monthExpenseCents)}</Text>
            <Text style={{ fontSize: 12, color: p.blue, fontWeight: '700' }}>Proj. {formatBRL(cashOverview.projectedBalanceCents)}</Text>
          </View>
        </ModernCard>
      ) : null}

      {/* Direct Action Strip */}
      <View style={styles.actionRow}>
        <ModernButton p={p} label={isCard ? '+ Compra' : '+ Lançar'} compact primary onPress={() => onNewTxForAccount(account)} />
        {cardSummary && cardSummary.remainingCents > 0 ? (
          <ModernButton p={p} label="Pagar fatura" compact onPress={() => onPayInvoice(cardSummary)} />
        ) : null}
        <ModernButton p={p} label="Editar" compact onPress={() => onEditAccount(account)} />
        <ModernButton p={p} label="Excluir" compact danger onPress={() => onDeleteAccount(account.id)} />
      </View>

      {/* Movements */}
      <ModernCard p={p} style={{ padding: 0, overflow: 'hidden' }}>
        <View style={[styles.listHeader, { borderBottomColor: p.border }]}>
          <Text style={{ fontSize: 14, fontWeight: '800', color: p.ink }}>
            {isCard ? `Fatura · ${formatMonthLabel(month)}` : `Extrato · ${formatMonthLabel(month)}`}
          </Text>
          <Text style={{ fontSize: 12, color: p.muted }}>{movements.length} itens</Text>
        </View>
        {movements.length === 0 ? (
          <Text style={{ color: p.muted, textAlign: 'center', padding: 28 }}>Sem movimentações neste mês.</Text>
        ) : (
          movements.map((tx) => {
            const paid = tx.status === 'paid';
            const isCredit =
              tx.type === 'income' ||
              (tx.type === 'transfer' && tx.targetAccountId === account.id) ||
              (isCard && tx.type === 'cardPayment');
            return (
              <Pressable key={tx.id} onPress={() => onEditTx(tx)} style={[styles.txRow, { borderBottomColor: p.border }]}>
                <View style={{ flex: 1 }}>
                  <Text numberOfLines={1} style={{ fontSize: 13.5, fontWeight: '700', color: p.ink }}>
                    {tx.name}{tx.installmentCount > 1 ? ` (${tx.installmentNumber}/${tx.installmentCount})` : ''}
                  </Text>
                  <Text style={{ fontSize: 11.5, color: p.muted }}>{formatShortDate(tx.date)} · {tx.category}</Text>
                </View>
                <Pressable
                  onPress={() => void togglePaid(tx)}
                  style={[
                    styles.pill,
                    { backgroundColor: paid ? `${p.green}18` : `${p.amber}18`, borderColor: paid ? `${p.green}44` : `${p.amber}44` },
                  ]}
                >
                  <Text style={{ fontSize: 10.5, fontWeight: '700', color: paid ? p.green : p.amber }}>
                    {paid ? 'Pago' : tx.projected ? 'Prev.' : 'Pend.'}
                  </Text>
                </Pressable>
                <Text style={{ fontSize: 13.5, fontWeight: '800', color: isCredit ? p.green : p.red }}>
                  {isCredit ? '+' : '-'}{formatBRL(tx.amountCents)}
                </Text>
                <Pressable onPress={() => onDeleteTx(tx)} style={{ padding: 4 }}>
                  <Text style={{ color: p.muted }}>✕</Text>
                </Pressable>
              </Pressable>
            );
          })
        )}
      </ModernCard>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  body: { padding: 16, gap: 14, paddingBottom: 28 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  cardHero: { borderRadius: 18, padding: 18 },
  chip: { width: 32, height: 22, borderRadius: 6 },
  actionRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  listHeader: { flexDirection: 'row', justifyContent: 'space-between', padding: 14, borderBottomWidth: 1 },
  txRow: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 14, borderBottomWidth: 1 },
  pill: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 99, borderWidth: 1 },
});
