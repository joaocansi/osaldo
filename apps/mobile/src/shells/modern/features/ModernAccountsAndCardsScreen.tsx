import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import {
  CASH_ACCOUNT_KIND_OPTIONS,
  accountKindLabel,
  formatBRL,
  invoiceStatusLabel,
  type CardInvoiceSummary,
  type FinanceAccount,
} from '@saldo/core';
import { resolveCardVisualTheme, type ModernPalette } from '@saldo/design-tokens';
import { useCashAccounts, useCreditCards, useSaldo } from '@saldo/shared-hooks';
import { ModernButton } from '../ui/ModernButton';
import { ModernCard } from '../ui/ModernCard';
import { ModernMonthStepper } from '../ui/ModernMonthStepper';
import { ModernProgressBar } from '../ui/ModernProgressBar';

/**
 * Modern Mobile `Carteira` screen combining:
 * - Option 3 full-info Account Category Cards (no per-card launch button)
 * - Option 2 Rich Credit Cards with bank-colored banner, limit bar, and direct Pay Invoice
 * Tapping any account or card drills down into `ModernAccountDetailScreen`.
 */
export function ModernAccountsAndCardsScreen({
  p,
  onNewAccount,
  onNewCard,
  onTransfer,
  onOpenAccount,
  onPayInvoice,
}: {
  p: ModernPalette;
  onNewAccount: () => void;
  onNewCard: () => void;
  onTransfer: () => void;
  onOpenAccount: (acc: FinanceAccount) => void;
  onPayInvoice: (summary: CardInvoiceSummary) => void;
}) {
  const { month, setMonth } = useSaldo();
  const { overviews, filteredOverviews, filterKind, setFilterKind, totals: cash } = useCashAccounts();
  const { summaries: cards, totals: cardTotals } = useCreditCards();
  const [segment, setSegment] = useState<'accounts' | 'cards'>('accounts');

  return (
    <ScrollView contentContainerStyle={styles.body}>
      <View style={styles.rowBetween}>
        <Text style={[styles.title, { color: p.ink }]}>Carteira</Text>
        <ModernMonthStepper p={p} month={month} onChange={setMonth} />
      </View>

      <View style={styles.rowBetween}>
        <View style={{ flexDirection: 'row', gap: 6 }}>
          <ModernButton p={p} label={`Contas (${overviews.length})`} compact primary={segment === 'accounts'} onPress={() => setSegment('accounts')} />
          <ModernButton p={p} label={`Cartões (${cards.length})`} compact primary={segment === 'cards'} onPress={() => setSegment('cards')} />
        </View>
        {segment === 'accounts' ? (
          <View style={{ flexDirection: 'row', gap: 6 }}>
            <ModernButton p={p} label="Transferir" compact disabled={overviews.length < 2} onPress={onTransfer} />
            <ModernButton p={p} label="+ Conta" compact primary onPress={onNewAccount} />
          </View>
        ) : (
          <ModernButton p={p} label="+ Cartão" compact primary onPress={onNewCard} />
        )}
      </View>

      {segment === 'accounts' ? (
        <>
          <ModernCard p={p} style={styles.kpiRow}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 11.5, color: p.muted }}>Saldo atual</Text>
              <Text style={{ fontSize: 18, fontWeight: '800', color: p.ink, marginTop: 2 }}>{formatBRL(cash.balanceCents)}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 11.5, color: p.muted }}>Projetado fim mês</Text>
              <Text style={{ fontSize: 18, fontWeight: '800', color: p.blue, marginTop: 2 }}>{formatBRL(cash.projectedCents)}</Text>
            </View>
          </ModernCard>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
            <ModernButton p={p} label="Todas" compact primary={filterKind === 'all'} onPress={() => setFilterKind('all')} />
            {Object.entries(CASH_ACCOUNT_KIND_OPTIONS).map(([k, lbl]) => (
              <ModernButton key={k} p={p} label={lbl} compact primary={filterKind === k} onPress={() => setFilterKind(k)} />
            ))}
          </ScrollView>

          {filteredOverviews.map((o) => (
            <ModernCard key={o.account.id} p={p} onPress={() => onOpenAccount(o.account)} style={{ gap: 6 }}>
              <View style={styles.rowBetween}>
                <Text style={{ fontSize: 11, fontWeight: '700', color: p.muted }}>
                  {accountKindLabel(o.account.kind).toUpperCase()}
                </Text>
                <Text style={{ fontSize: 11.5, fontWeight: '700', color: p.blue }}>Detalhes ›</Text>
              </View>
              <Text style={{ fontSize: 16, fontWeight: '800', color: p.ink }}>{o.account.name}</Text>
              <Text style={{ fontSize: 22, fontWeight: '800', color: o.currentBalanceCents < 0 ? p.red : p.ink }}>
                {formatBRL(o.currentBalanceCents)}
              </Text>
              <View style={[styles.rowBetween, { paddingTop: 8, borderTopWidth: 1, borderTopColor: p.border }]}>
                <Text style={{ fontSize: 12, color: p.green }}>+{formatBRL(o.monthIncomeCents)}</Text>
                <Text style={{ fontSize: 12, color: p.red }}>-{formatBRL(o.monthExpenseCents)}</Text>
                <Text style={{ fontSize: 12, color: p.blue, fontWeight: '700' }}>Proj. {formatBRL(o.projectedBalanceCents)}</Text>
              </View>
            </ModernCard>
          ))}
        </>
      ) : (
        <>
          <ModernCard p={p} style={styles.kpiRow}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 11.5, color: p.muted }}>Faturas abertas</Text>
              <Text style={{ fontSize: 18, fontWeight: '800', color: p.red, marginTop: 2 }}>{formatBRL(cardTotals.totalOpenInvoicesCents)}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 11.5, color: p.muted }}>Disponível ({Math.round(cardTotals.usageRatio * 100)}% uso)</Text>
              <Text style={{ fontSize: 18, fontWeight: '800', color: p.green, marginTop: 2 }}>{formatBRL(cardTotals.totalAvailableCents)}</Text>
            </View>
          </ModernCard>

          {cards.map((s) => {
            const theme = resolveCardVisualTheme(s.card.name, s.card.cardStyle);
            const pct = Math.min(100, Math.round(s.usageRatio * 100));
            const monthRatio = s.card.creditLimitCents > 0 ? s.remainingCents / s.card.creditLimitCents : 0;
            const futureRatio = Math.max(0, s.usageRatio - monthRatio);
            const stColor =
              s.invoiceStatus === 'paid'
                ? p.green
                : s.invoiceStatus === 'partial'
                  ? p.amber
                  : s.invoiceStatus === 'open'
                    ? p.red
                    : p.muted;
            return (
              <ModernCard key={s.card.id} p={p} onPress={() => onOpenAccount(s.card)} style={{ gap: 12 }}>
                <View style={[styles.cardBanner, { backgroundColor: theme.gradient[0] }]}>
                  <View style={styles.rowBetween}>
                    <View style={[styles.chip, { backgroundColor: theme.chip }]} />
                    <Text style={{ color: '#FFFFFF', fontSize: 11, fontWeight: '800', opacity: 0.9 }}>
                      {(s.card.cardBrand ?? 'CRÉDITO').toUpperCase()}
                    </Text>
                  </View>
                  <View style={[styles.rowBetween, { marginTop: 14 }]}>
                    <View>
                      <Text style={{ color: '#FFFFFF', fontSize: 16, fontWeight: '800' }}>{s.card.name}</Text>
                      <Text style={{ color: '#FFFFFF', fontSize: 11.5, opacity: 0.8 }}>
                        {s.card.lastFourDigits ? `•••• ${s.card.lastFourDigits}` : `Fecha ${s.card.closingDay} · Vence ${s.card.dueDay}`}
                      </Text>
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                      <Text style={{ color: '#FFFFFF', fontSize: 10.5, opacity: 0.8 }}>
                        {s.invoiceStatus === 'paid' ? 'Fatura paga' : 'Em aberto'}
                      </Text>
                      <Text style={{ color: '#FFFFFF', fontSize: 18, fontWeight: '800' }}>
                        {s.invoiceStatus === 'paid' ? formatBRL(s.totalChargesCents) : formatBRL(s.remainingCents)}
                      </Text>
                    </View>
                  </View>
                </View>

                <View style={styles.rowBetween}>
                  <View style={{ paddingHorizontal: 9, paddingVertical: 3, borderRadius: 99, backgroundColor: `${stColor}20` }}>
                    <Text style={{ fontSize: 11, fontWeight: '800', color: stColor }}>
                      {invoiceStatusLabel(s.invoiceStatus)}
                    </Text>
                  </View>
                  <Text style={{ fontSize: 11.5, color: p.muted }}>
                    {s.paidCents > 0
                      ? `Pago ${formatBRL(s.paidCents)} de ${formatBRL(s.totalChargesCents)}`
                      : `Total ${formatBRL(s.totalChargesCents)}`}
                  </Text>
                </View>

                <ModernProgressBar
                  p={p}
                  ratio={monthRatio}
                  secondaryRatio={futureRatio}
                  color={pct >= 85 ? p.red : p.blue}
                  secondaryColor={p.amber}
                />

                <View style={styles.rowBetween}>
                  <Text style={{ fontSize: 12, color: p.green, fontWeight: '700' }}>Disp. {formatBRL(s.availableLimitCents)}</Text>
                  <Text style={{ fontSize: 12, color: p.muted }}>Limite {formatBRL(s.card.creditLimitCents)} ({pct}%)</Text>
                </View>

                <View style={styles.rowBetween}>
                  <Text style={{ fontSize: 11.5, color: p.muted }}>
                    Fecha {s.card.closingDay} · Vence {s.card.dueDay}
                    {s.payments.length > 0 ? ` · ${s.payments.length} pgto(s)` : ''}
                  </Text>
                  {s.remainingCents > 0 ? (
                    <ModernButton p={p} label={s.paidCents > 0 ? 'Pagar restante' : 'Pagar fatura'} compact primary onPress={() => onPayInvoice(s)} />
                  ) : (
                    <Text style={{ fontSize: 12, color: p.blue, fontWeight: '700' }}>Ver fatura ›</Text>
                  )}
                </View>
              </ModernCard>
            );
          })}
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  body: { padding: 16, gap: 12, paddingBottom: 28 },
  title: { fontSize: 22, fontWeight: '800' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  kpiRow: { flexDirection: 'row', gap: 12 },
  cardBanner: { borderRadius: 14, padding: 16 },
  chip: { width: 30, height: 20, borderRadius: 5 },
});
