import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { CheckCircle2, ChevronRight, CreditCard, Plus } from 'lucide-react-native';
import {
  formatBRL,
  formatShortDate,
  invoiceStatusLabel,
  type CardInvoiceSummary,
  type FinanceAccount,
} from '@saldo/core';
import type { ClassicPalette } from '@saldo/design-tokens';
import { useCreditCards, useSaldo } from '@saldo/shared-hooks';
import { ClassicButton } from '../ui/ClassicButton';

/** Ledger Classic Mobile `Cartões` screen with KPI strip, invoice status badges, and payment history table. */
export function ClassicCardsScreen({
  p,
  onNewCard,
  onOpenCard,
  onPayCard,
}: {
  p: ClassicPalette;
  onNewCard: () => void;
  onOpenCard: (card: FinanceAccount) => void;
  onPayCard: (summary: CardInvoiceSummary) => void;
}) {
  const { snapshot } = useSaldo();
  const { summaries, totals } = useCreditCards();
  const accountById = new Map(snapshot.accounts.map((a) => [a.id, a]));
  const allPayments = summaries.flatMap((s) =>
    s.payments.map((pay) => ({ card: s.card, payment: pay })),
  );

  return (
    <View style={{ flex: 1, backgroundColor: p.bg }}>
      <View style={[styles.kpiBar, { backgroundColor: p.rowEven, borderBottomColor: p.border }]}>
        <View style={[styles.kpiCell, { borderRightColor: p.grid }]}>
          <Text style={[styles.kpiLabel, { color: p.muted }]}>FATURAS ABERTAS</Text>
          <Text style={[styles.kpiVal, { color: totals.totalOpenInvoicesCents > 0 ? p.red : p.ink }]}>
            {formatBRL(totals.totalOpenInvoicesCents)}
          </Text>
        </View>
        <View style={[styles.kpiCell, { borderRightColor: p.grid }]}>
          <Text style={[styles.kpiLabel, { color: p.muted }]}>DISPONÍVEL</Text>
          <Text style={[styles.kpiVal, { color: p.green }]}>
            {formatBRL(totals.totalAvailableCents)}
          </Text>
        </View>
        <View style={styles.kpiCell}>
          <Text style={[styles.kpiLabel, { color: p.muted }]}>USO GLOBAL</Text>
          <Text style={[styles.kpiVal, { color: p.blue }]}>
            {Math.round(totals.usageRatio * 100)}%
          </Text>
        </View>
      </View>

      <View style={[styles.toolbar, { backgroundColor: p.toolbar, borderBottomColor: p.border }]}>
        <ClassicButton
          p={p}
          label="Novo cartão"
          icon={<Plus size={13} color={p.accentInk} />}
          primary
          compact
          onPress={onNewCard}
        />
        <Text style={{ fontSize: 11, color: p.muted, flex: 1, textAlign: 'right' }}>
          {summaries.length} {summaries.length === 1 ? 'cartão ativo' : 'cartões ativos'}
        </Text>
      </View>

      <ScrollView style={{ flex: 1 }}>
        {summaries.length === 0 ? (
          <View style={styles.empty}>
            <Text style={{ color: p.muted, fontSize: 13 }}>Nenhum cartão cadastrado.</Text>
            <ClassicButton
              p={p}
              label="Novo cartão"
              icon={<Plus size={13} color={p.accentInk} />}
              primary
              compact
              onPress={onNewCard}
            />
          </View>
        ) : (
          summaries.map((s, idx) => {
            const stColor =
              s.invoiceStatus === 'paid'
                ? p.green
                : s.invoiceStatus === 'partial'
                  ? p.amber
                  : s.invoiceStatus === 'open'
                    ? p.red
                    : p.muted;
            const pct = Math.min(100, Math.round(s.usageRatio * 100));
            return (
              <Pressable
                key={s.card.id}
                onPress={() => onOpenCard(s.card)}
                style={[
                  styles.row,
                  { backgroundColor: idx % 2 === 1 ? p.rowOdd : p.rowEven, borderBottomColor: p.grid },
                ]}
              >
                <View style={[styles.iconBox, { backgroundColor: p.head, borderColor: p.border }]}>
                  <CreditCard size={15} color={p.ink} />
                </View>
                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                    <Text style={[styles.title, { color: p.ink }]}>
                      {s.card.name}{s.card.lastFourDigits ? ` ••${s.card.lastFourDigits}` : ''}
                    </Text>
                    <View style={{ paddingHorizontal: 5, paddingVertical: 1.5, borderWidth: 1, borderColor: stColor, borderRadius: 2 }}>
                      <Text style={{ fontSize: 9, fontWeight: '800', color: stColor }}>
                        {invoiceStatusLabel(s.invoiceStatus).toUpperCase()}
                      </Text>
                    </View>
                  </View>
                  <Text style={[styles.sub, { color: p.muted }]}>
                    Fecha {s.card.closingDay} · Vence {s.card.dueDay} · Total {formatBRL(s.totalChargesCents)} · Pago {formatBRL(s.paidCents)}
                  </Text>
                  <View style={[styles.barTrack, { backgroundColor: p.grid }]}>
                    <View style={[styles.barFill, { width: `${pct}%`, backgroundColor: pct >= 85 ? p.red : p.blue }]} />
                  </View>
                  <Text style={{ fontSize: 10.5, color: p.muted, marginTop: 3 }}>
                    Disp. {formatBRL(s.availableLimitCents)} ({pct}% usado)
                  </Text>
                </View>
                <View style={{ alignItems: 'flex-end', gap: 6 }}>
                  <Text style={[styles.amt, { color: s.remainingCents > 0 ? p.red : p.green }]}>
                    {formatBRL(s.remainingCents)}
                  </Text>
                  {s.remainingCents > 0 ? (
                    <ClassicButton
                      p={p}
                      label={s.paidCents > 0 ? 'Pagar rest.' : 'Pagar'}
                      primary
                      compact
                      onPress={() => onPayCard(s)}
                    />
                  ) : (
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                      <Text style={{ fontSize: 10.5, color: p.blue, fontWeight: '700' }}>Fatura</Text>
                      <ChevronRight size={12} color={p.blue} />
                    </View>
                  )}
                </View>
              </Pressable>
            );
          })
        )}

        {/* Payment history table mirroring Desktop Classic */}
        <View style={[styles.sectionHead, { backgroundColor: p.head, borderTopColor: p.border, borderBottomColor: p.border }]}>
          <Text style={[styles.sectionTitle, { color: p.ink }]}>
            PAGAMENTOS DE FATURA REGISTRADOS ({allPayments.length})
          </Text>
        </View>
        {allPayments.length === 0 ? (
          <Text style={{ padding: 12, fontSize: 12, color: p.muted }}>
            Nenhum pagamento de fatura registrado para este mês.
          </Text>
        ) : (
          allPayments.map(({ card, payment }, idx) => (
            <View
              key={payment.id}
              style={[
                styles.payRow,
                { backgroundColor: idx % 2 === 1 ? p.rowOdd : p.rowEven, borderBottomColor: p.grid },
              ]}
            >
              <CheckCircle2 size={14} color={p.green} />
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 12.5, fontWeight: '700', color: p.ink }}>{card.name}</Text>
                <Text style={{ fontSize: 11, color: p.muted }}>
                  {formatShortDate(payment.date, true)} · Origem: {accountById.get(payment.accountId)?.name ?? 'Conta removida'}
                </Text>
              </View>
              <Text style={{ fontSize: 12.5, fontWeight: '800', color: p.green }}>
                {formatBRL(payment.amountCents)}
              </Text>
            </View>
          ))
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  kpiBar: { flexDirection: 'row', borderBottomWidth: 1 },
  kpiCell: { flex: 1, paddingHorizontal: 8, paddingVertical: 8, borderRightWidth: 1, borderRightColor: 'transparent' },
  kpiLabel: { fontSize: 9, fontWeight: '800' },
  kpiVal: { fontSize: 13, fontWeight: '800', marginTop: 2 },
  toolbar: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 8, borderBottomWidth: 1 },
  empty: { padding: 32, alignItems: 'center', gap: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12, paddingVertical: 11, borderBottomWidth: 1 },
  iconBox: { width: 32, height: 32, borderRadius: 3, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 13.5, fontWeight: '700' },
  sub: { fontSize: 11, marginTop: 2 },
  barTrack: { height: 4, borderRadius: 2, marginTop: 6, overflow: 'hidden' },
  barFill: { height: 4, borderRadius: 2 },
  amt: { fontSize: 14, fontWeight: '800' },
  sectionHead: { paddingHorizontal: 12, paddingVertical: 7, borderTopWidth: 1, borderBottomWidth: 1, marginTop: 12 },
  sectionTitle: { fontSize: 10.5, fontWeight: '800', letterSpacing: 0.4 },
  payRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, paddingVertical: 9, borderBottomWidth: 1 },
});
