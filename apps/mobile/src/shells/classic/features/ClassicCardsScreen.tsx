import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import {
  formatBRL,
  invoiceStatusLabel,
  type CardInvoiceSummary,
  type FinanceAccount,
} from '@saldo/core';
import type { ClassicPalette } from '@saldo/design-tokens';
import { useCreditCards } from '@saldo/shared-hooks';
import { ClassicButton } from '../ui/ClassicButton';

/** Ledger Classic Mobile `Cartões` screen with direct Pay Invoice & tap-to-open Card Detail. */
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
  const { summaries, totals } = useCreditCards();

  return (
    <View style={{ flex: 1, backgroundColor: p.bg }}>
      <View style={[styles.toolbar, { backgroundColor: p.toolbar, borderBottomColor: p.border }]}>
        <ClassicButton p={p} label="+ Cartão" primary compact onPress={onNewCard} />
        <Text style={{ fontSize: 11.5, fontWeight: '700', color: p.ink, flex: 1, textAlign: 'right' }}>
          Abertas: {formatBRL(totals.totalOpenInvoicesCents)} · {Math.round(totals.usageRatio * 100)}% uso
        </Text>
      </View>

      <ScrollView style={{ flex: 1 }}>
        {summaries.length === 0 ? (
          <View style={styles.empty}>
            <Text style={{ color: p.muted, fontSize: 13 }}>Nenhum cartão cadastrado.</Text>
            <ClassicButton p={p} label="+ Novo cartão" primary compact onPress={onNewCard} />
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
            return (
              <Pressable
                key={s.card.id}
                onPress={() => onOpenCard(s.card)}
                style={[
                  styles.row,
                  { backgroundColor: idx % 2 === 1 ? p.rowOdd : p.rowEven, borderBottomColor: p.grid },
                ]}
              >
                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Text style={[styles.title, { color: p.ink }]}>
                      {s.card.name}{s.card.lastFourDigits ? ` ••${s.card.lastFourDigits}` : ''}
                    </Text>
                    <View style={{ paddingHorizontal: 5, paddingVertical: 1, borderWidth: 1, borderColor: stColor, borderRadius: 2 }}>
                      <Text style={{ fontSize: 9.5, fontWeight: '800', color: stColor }}>
                        {invoiceStatusLabel(s.invoiceStatus).toUpperCase()}
                      </Text>
                    </View>
                  </View>
                  <Text style={[styles.sub, { color: p.muted }]}>
                    Total {formatBRL(s.totalChargesCents)} · Pago {formatBRL(s.paidCents)} · Disp. {formatBRL(s.availableLimitCents)}
                  </Text>
                </View>
                <View style={{ alignItems: 'flex-end', gap: 6 }}>
                  <Text style={[styles.amt, { color: s.remainingCents > 0 ? p.red : p.green }]}>
                    {formatBRL(s.remainingCents)}
                  </Text>
                  {s.remainingCents > 0 ? (
                    <ClassicButton p={p} label={s.paidCents > 0 ? 'Pagar rest.' : 'Pagar'} primary compact onPress={() => onPayCard(s)} />
                  ) : (
                    <Text style={{ fontSize: 10.5, color: p.blue, fontWeight: '700' }}>Fatura ›</Text>
                  )}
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
  toolbar: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 8, borderBottomWidth: 1 },
  empty: { padding: 32, alignItems: 'center', gap: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12, paddingVertical: 11, borderBottomWidth: 1 },
  title: { fontSize: 13.5, fontWeight: '700' },
  sub: { fontSize: 11, marginTop: 2 },
  amt: { fontSize: 14, fontWeight: '800' },
});
