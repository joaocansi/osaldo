import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import {
  accountKindLabel,
  formatBRL,
  formatMonthLabel,
  formatNumericBRL,
  formatShortDate,
  invoiceStatusLabel,
  type CardInvoiceSummary,
  type FinanceAccount,
  type FinanceTransaction,
} from '@saldo/core';
import type { ClassicPalette } from '@saldo/design-tokens';
import {
  useCashAccounts,
  useCreditCards,
  useLedgerRegister,
  useSaldo,
} from '@saldo/shared-hooks';
import { confirmDestructiveAction } from '../../../adapters/mobile-confirm';
import { ClassicButton } from '../ui/ClassicButton';

/** Individual Account or Credit Card detail & statement screen for Ledger Classic Mobile. */
export function ClassicAccountDetailScreen({
  p,
  account,
  onBack,
  onEditAccount,
  onDeleteAccount,
  onNewTxForAccount,
  onEditTx,
  onDeleteTx,
  onPayCard,
}: {
  p: ClassicPalette;
  account: FinanceAccount;
  onBack: () => void;
  onEditAccount: (acc: FinanceAccount) => void;
  onDeleteAccount: (id: string) => void;
  onNewTxForAccount: (acc: FinanceAccount) => void;
  onEditTx: (tx: FinanceTransaction) => void;
  onDeleteTx: (tx: FinanceTransaction) => void;
  onPayCard: (summary: CardInvoiceSummary) => void;
}) {
  const { month } = useSaldo();
  const { overviews } = useCashAccounts();
  const { summaries } = useCreditCards();
  const { monthTransactions, togglePaid, accountById } = useLedgerRegister();

  const isCard = account.kind === 'card';
  const cashOverview = !isCard ? overviews.find((o) => o.account.id === account.id) : null;
  const cardSummary = isCard ? summaries.find((s) => s.card.id === account.id) : null;
  const movements = isCard && cardSummary
    ? cardSummary.charges
    : monthTransactions.filter((t) => t.accountId === account.id || t.targetAccountId === account.id);
  const stColor =
    cardSummary?.invoiceStatus === 'paid'
      ? p.green
      : cardSummary?.invoiceStatus === 'partial'
        ? p.amber
        : cardSummary?.invoiceStatus === 'open'
          ? p.red
          : p.muted;

  return (
    <View style={{ flex: 1, backgroundColor: p.bg }}>
      <View style={[styles.bar, { backgroundColor: p.toolbar, borderBottomColor: p.border }]}>
        <ClassicButton p={p} label="← Voltar" compact onPress={onBack} />
        <View style={{ flex: 1 }}>
          <Text numberOfLines={1} style={[styles.name, { color: p.ink }]}>
            {account.name}{isCard && account.lastFourDigits ? ` ••${account.lastFourDigits}` : ''}
          </Text>
          <Text style={{ fontSize: 10.5, color: p.muted }}>
            {isCard ? `Fecha ${account.closingDay} · Vence ${account.dueDay}` : accountKindLabel(account.kind)}
          </Text>
        </View>
        <ClassicButton p={p} label="Editar" compact onPress={() => onEditAccount(account)} />
        <ClassicButton
          p={p}
          label="Excluir"
          compact
          danger
          onPress={() =>
            confirmDestructiveAction({
              title: isCard ? 'Excluir cartão' : 'Excluir conta',
              message: `Deseja remover "${account.name}"? Lançamentos futuros e recorrências serão removidos; o histórico pago anterior será preservado.`,
              confirmLabel: 'Excluir',
              onConfirm: () => onDeleteAccount(account.id),
            })
          }
        />
      </View>

      {/* KPI Strip */}
      <View style={[styles.kpiGrid, { backgroundColor: p.rowEven, borderBottomColor: p.border }]}>
        {isCard && cardSummary ? (
          <>
            <View style={[styles.kpiCell, { borderRightColor: p.grid }]}>
              <Text style={[styles.kpiLabel, { color: p.muted }]}>STATUS</Text>
              <Text style={[styles.kpiVal, { color: stColor }]}>{invoiceStatusLabel(cardSummary.invoiceStatus).toUpperCase()}</Text>
            </View>
            <View style={[styles.kpiCell, { borderRightColor: p.grid }]}>
              <Text style={[styles.kpiLabel, { color: p.muted }]}>PAGO</Text>
              <Text style={[styles.kpiVal, { color: p.green }]}>{formatBRL(cardSummary.paidCents)}</Text>
            </View>
            <View style={styles.kpiCell}>
              <Text style={[styles.kpiLabel, { color: p.muted }]}>EM ABERTO</Text>
              <Text style={[styles.kpiVal, { color: cardSummary.remainingCents > 0 ? p.red : p.green }]}>
                {formatBRL(cardSummary.remainingCents)}
              </Text>
            </View>
          </>
        ) : cashOverview ? (
          <>
            <View style={[styles.kpiCell, { borderRightColor: p.grid }]}>
              <Text style={[styles.kpiLabel, { color: p.muted }]}>SALDO ATUAL</Text>
              <Text style={[styles.kpiVal, { color: cashOverview.currentBalanceCents < 0 ? p.red : p.ink }]}>
                {formatBRL(cashOverview.currentBalanceCents)}
              </Text>
            </View>
            <View style={[styles.kpiCell, { borderRightColor: p.grid }]}>
              <Text style={[styles.kpiLabel, { color: p.muted }]}>PROJETADO</Text>
              <Text style={[styles.kpiVal, { color: p.blue }]}>{formatBRL(cashOverview.projectedBalanceCents)}</Text>
            </View>
            <View style={styles.kpiCell}>
              <Text style={[styles.kpiLabel, { color: p.muted }]}>FLUXO MÊS</Text>
              <Text style={[styles.kpiVal, { color: p.ink }]}>
                +{formatNumericBRL(cashOverview.monthIncomeCents)} / -{formatNumericBRL(cashOverview.monthExpenseCents)}
              </Text>
            </View>
          </>
        ) : null}
      </View>

      {/* Direct Actions */}
      <View style={[styles.actions, { backgroundColor: p.head, borderBottomColor: p.border }]}>
        <ClassicButton p={p} label={isCard ? '+ Nova compra' : '+ Novo lançamento'} primary compact onPress={() => onNewTxForAccount(account)} />
        {cardSummary && cardSummary.remainingCents > 0 ? (
          <ClassicButton p={p} label="Pagar fatura" compact onPress={() => onPayCard(cardSummary)} />
        ) : null}
      </View>

      <ScrollView style={{ flex: 1 }}>
        {isCard && cardSummary ? (
          <View style={{ borderBottomWidth: 2, borderBottomColor: p.border }}>
            <View style={{ paddingHorizontal: 10, paddingVertical: 6, backgroundColor: p.head, borderBottomWidth: 1, borderBottomColor: p.border }}>
              <Text style={{ fontSize: 10, fontWeight: '800', color: p.muted }}>
                PAGAMENTOS REGISTRADOS ({cardSummary.payments.length})
              </Text>
            </View>
            {cardSummary.payments.length === 0 ? (
              <Text style={{ padding: 10, fontSize: 12, color: p.muted }}>Nenhum pagamento registrado nesta fatura.</Text>
            ) : (
              cardSummary.payments.map((pay) => (
                <View key={pay.id} style={[styles.row, { backgroundColor: p.rowOdd, borderBottomColor: p.grid }]}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 12.5, fontWeight: '700', color: p.ink }}>
                      Via {accountById.get(pay.accountId)?.name ?? 'Conta'}
                    </Text>
                    <Text style={{ fontSize: 10.5, color: p.muted }}>{formatShortDate(pay.date, true)}</Text>
                  </View>
                  <Text style={{ fontSize: 12.5, fontWeight: '800', color: p.green }}>+{formatNumericBRL(pay.amountCents)}</Text>
                  <Pressable onPress={() => onDeleteTx(pay)} style={{ padding: 4 }}>
                    <Text style={{ color: p.muted, fontSize: 13 }}>✕</Text>
                  </Pressable>
                </View>
              ))
            )}
          </View>
        ) : null}
        {movements.length === 0 ? (
          <View style={styles.empty}>
            <Text style={{ color: p.muted, fontSize: 13 }}>
              Sem movimentações em {formatMonthLabel(month)}.
            </Text>
          </View>
        ) : (
          movements.map((tx, idx) => {
            const paid = tx.status === 'paid';
            const isCredit =
              tx.type === 'income' ||
              (tx.type === 'transfer' && tx.targetAccountId === account.id) ||
              (isCard && tx.type === 'cardPayment');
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
                  onPress={() => void togglePaid(tx)}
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
                  <Text numberOfLines={1} style={[styles.txName, { color: p.ink }]}>
                    {tx.name}{tx.installmentCount > 1 ? ` [${tx.installmentNumber}/${tx.installmentCount}]` : ''}
                  </Text>
                  <Text style={{ fontSize: 11, color: p.muted }}>{formatShortDate(tx.date, true)} · {tx.category}</Text>
                </View>
                <Text style={{ fontSize: 13, fontWeight: '800', color: isCredit ? p.green : p.red }}>
                  {isCredit ? '+' : '-'}{formatNumericBRL(tx.amountCents)}
                </Text>
                <Pressable onPress={() => onDeleteTx(tx)} style={{ padding: 4 }}>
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
  bar: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 10, borderBottomWidth: 1 },
  name: { fontSize: 14, fontWeight: '800' },
  kpiGrid: { flexDirection: 'row', borderBottomWidth: 1 },
  kpiCell: { flex: 1, padding: 10, borderRightWidth: 1 },
  kpiLabel: { fontSize: 9.5, fontWeight: '800' },
  kpiVal: { fontSize: 12.5, fontWeight: '800', marginTop: 2 },
  actions: { flexDirection: 'row', gap: 8, padding: 8, borderBottomWidth: 1 },
  empty: { padding: 32, alignItems: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 10, paddingVertical: 9, borderBottomWidth: 1 },
  badge: { paddingHorizontal: 6, paddingVertical: 3, borderRadius: 2, borderWidth: 1 },
  txName: { fontSize: 13, fontWeight: '700' },
});
