import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import {
  ArrowLeftRight,
  CheckCircle2,
  ChevronRight,
  CreditCard,
  Landmark,
  Plus,
} from 'lucide-react-native';
import {
  CASH_ACCOUNT_KIND_OPTIONS,
  accountKindLabel,
  formatBRL,
  invoiceStatusLabel,
  type CardInvoiceSummary,
  type FinanceAccount,
} from '@saldo/core';
import { resolveCardVisualTheme, type ModernPalette } from '@saldo/design-tokens';
import { useCashAccounts, useCreditCards } from '@saldo/shared-hooks';
import { ModernButton } from '../ui/ModernButton';
import { ModernCard } from '../ui/ModernCard';
import { ModernAccountKindIcon } from '../ui/ModernCategoryIcons';
import { ModernProgressBar } from '../ui/ModernProgressBar';

/**
 * Desktop-faithful Modern Mobile `Carteira` screen combining:
 * - Contas with 2x2 KPI cards, neutral category icon filters, and Account Detail drill-down
 * - Cartões with 2x2 KPI cards, rich bank-themed credit cards, payment status pills, and direct Pay Invoice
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
  const { overviews, filteredOverviews, filterKind, setFilterKind, totals: cash } = useCashAccounts();
  const { summaries: cards, totals: cardTotals } = useCreditCards();
  const [segment, setSegment] = useState<'accounts' | 'cards'>('accounts');

  const displayTotalCash = cash.isFutureMonth ? cash.projectedCents : cash.balanceCents;

  return (
    <ScrollView contentContainerStyle={styles.body}>
      <View style={styles.rowBetween}>
        <Text style={[styles.title, { color: p.ink }]}>
          {segment === 'accounts' ? 'Contas' : 'Cartões'}
        </Text>
        {segment === 'accounts' ? (
          <View style={{ flexDirection: 'row', gap: 6 }}>
            <ModernButton
              p={p}
              label="Transferir"
              icon={<ArrowLeftRight size={13} color={p.ink} />}
              compact
              disabled={overviews.length < 2}
              onPress={onTransfer}
            />
            <ModernButton
              p={p}
              label="Nova conta"
              icon={<Plus size={13} color={p.onPrimary} />}
              compact
              primary
              onPress={onNewAccount}
            />
          </View>
        ) : (
          <ModernButton
            p={p}
            label="Novo cartão"
            icon={<Plus size={13} color={p.onPrimary} />}
            compact
            primary
            onPress={onNewCard}
          />
        )}
      </View>

      {/* Segmented Contas | Cartões switch with icons */}
      <View style={[styles.segWrap, { backgroundColor: p.surface, borderColor: p.border }]}>
        <Pressable
          onPress={() => setSegment('accounts')}
          style={[styles.segBtn, segment === 'accounts' && { backgroundColor: p.primary }]}
        >
          <Landmark size={15} color={segment === 'accounts' ? p.onPrimary : p.muted} />
          <Text style={{ fontSize: 13, fontWeight: '700', color: segment === 'accounts' ? p.onPrimary : p.ink }}>
            Contas ({overviews.length})
          </Text>
        </Pressable>
        <Pressable
          onPress={() => setSegment('cards')}
          style={[styles.segBtn, segment === 'cards' && { backgroundColor: p.primary }]}
        >
          <CreditCard size={15} color={segment === 'cards' ? p.onPrimary : p.muted} />
          <Text style={{ fontSize: 13, fontWeight: '700', color: segment === 'cards' ? p.onPrimary : p.ink }}>
            Cartões ({cards.length})
          </Text>
        </Pressable>
      </View>

      {segment === 'accounts' ? (
        <>
          <View style={styles.grid2}>
            <ModernCard p={p} style={{ flex: 1, padding: 14 }}>
              <Text style={{ fontSize: 11.5, color: p.muted }}>{cash.isFutureMonth ? 'Saldo previsto' : 'Saldo atual'}</Text>
              <Text numberOfLines={1} style={{ fontSize: 17, fontWeight: '800', color: displayTotalCash < 0 ? p.red : p.ink, marginTop: 3 }}>
                {formatBRL(displayTotalCash)}
              </Text>
            </ModernCard>
            <ModernCard p={p} style={{ flex: 1, padding: 14 }}>
              <Text style={{ fontSize: 11.5, color: p.muted }}>Projetado fim mês</Text>
              <Text numberOfLines={1} style={{ fontSize: 17, fontWeight: '800', color: cash.projectedCents < 0 ? p.red : p.blue, marginTop: 3 }}>
                {formatBRL(cash.projectedCents)}
              </Text>
            </ModernCard>
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
            <ModernButton
              p={p}
              label={`Todas (${overviews.length})`}
              compact
              primary={filterKind === 'all'}
              onPress={() => setFilterKind('all')}
            />
            {Object.entries(CASH_ACCOUNT_KIND_OPTIONS).map(([k, lbl]) => {
              const active = filterKind === k;
              return (
                <ModernButton
                  key={k}
                  p={p}
                  label={lbl}
                  icon={<ModernAccountKindIcon kind={k} size={13} color={active ? p.onPrimary : p.muted} />}
                  compact
                  primary={active}
                  onPress={() => setFilterKind(k)}
                />
              );
            })}
          </ScrollView>

          {filteredOverviews.length === 0 ? (
            <ModernCard p={p} style={{ alignItems: 'center', gap: 10, paddingVertical: 26 }}>
              <Text style={{ fontSize: 13, color: p.muted }}>Nenhuma conta cadastrada nesta categoria.</Text>
              <ModernButton
                p={p}
                label="Nova conta"
                icon={<Plus size={14} color={p.onPrimary} />}
                compact
                primary
                onPress={onNewAccount}
              />
            </ModernCard>
          ) : (
            filteredOverviews.map((o) => {
              const displayBal = cash.isFutureMonth ? o.projectedBalanceCents : o.currentBalanceCents;
              return (
                <ModernCard key={o.account.id} p={p} onPress={() => onOpenAccount(o.account)} style={{ gap: 10 }}>
                  <View style={styles.rowBetween}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                      <View style={[styles.iconBox, { backgroundColor: p.surfaceAlt }]}>
                        <ModernAccountKindIcon kind={o.account.kind} size={18} color={p.muted} />
                      </View>
                      <View>
                        <Text style={{ fontSize: 15.5, fontWeight: '800', color: p.ink }}>{o.account.name}</Text>
                        <Text style={{ fontSize: 11.5, color: p.muted }}>{accountKindLabel(o.account.kind)}</Text>
                      </View>
                    </View>
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                      <Text style={{ fontSize: 12, fontWeight: '700', color: p.blue }}>Detalhes</Text>
                      <ChevronRight size={14} color={p.blue} />
                    </View>
                  </View>
                  <Text style={{ fontSize: 22, fontWeight: '800', color: displayBal < 0 ? p.red : p.ink }}>
                    {formatBRL(displayBal)}
                  </Text>
                  <View style={[styles.rowBetween, { paddingTop: 8, borderTopWidth: 1, borderTopColor: p.border }]}>
                    <Text style={{ fontSize: 12, color: p.green, fontWeight: '600' }}>+{formatBRL(o.monthIncomeCents)}</Text>
                    <Text style={{ fontSize: 12, color: p.red, fontWeight: '600' }}>-{formatBRL(o.monthExpenseCents)}</Text>
                    <Text style={{ fontSize: 12, color: p.blue, fontWeight: '700' }}>Proj. {formatBRL(o.projectedBalanceCents)}</Text>
                  </View>
                </ModernCard>
              );
            })
          )}
        </>
      ) : (
        <>
          <View style={styles.grid2}>
            <ModernCard p={p} style={{ flex: 1, padding: 14 }}>
              <Text style={{ fontSize: 11.5, color: p.muted }}>Faturas em aberto</Text>
              <Text numberOfLines={1} style={{ fontSize: 17, fontWeight: '800', color: p.red, marginTop: 3 }}>
                {formatBRL(cardTotals.totalOpenInvoicesCents)}
              </Text>
            </ModernCard>
            <ModernCard p={p} style={{ flex: 1, padding: 14 }}>
              <Text style={{ fontSize: 11.5, color: p.muted }}>Disponível ({Math.round(cardTotals.usageRatio * 100)}% uso)</Text>
              <Text numberOfLines={1} style={{ fontSize: 17, fontWeight: '800', color: p.green, marginTop: 3 }}>
                {formatBRL(cardTotals.totalAvailableCents)}
              </Text>
            </ModernCard>
          </View>

          {cards.length === 0 ? (
            <ModernCard p={p} style={{ alignItems: 'center', gap: 10, paddingVertical: 26 }}>
              <Text style={{ fontSize: 13, color: p.muted }}>Nenhum cartão cadastrado.</Text>
              <ModernButton
                p={p}
                label="Novo cartão"
                icon={<Plus size={14} color={p.onPrimary} />}
                compact
                primary
                onPress={onNewCard}
              />
            </ModernCard>
          ) : (
            cards.map((s) => {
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
                      <Text style={{ color: '#FFFFFF', fontSize: 11, fontWeight: '800', letterSpacing: 0.6, opacity: 0.9 }}>
                        {(s.card.cardBrand ?? 'CRÉDITO').toUpperCase()}
                      </Text>
                    </View>
                    <View style={[styles.rowBetween, { marginTop: 18 }]}>
                      <View>
                        <Text style={{ color: '#FFFFFF', fontSize: 16, fontWeight: '800' }}>{s.card.name}</Text>
                        <Text style={{ color: '#FFFFFF', fontSize: 11.5, opacity: 0.8, marginTop: 2 }}>
                          {s.card.lastFourDigits ? `•••• •••• •••• ${s.card.lastFourDigits}` : `Fecha ${s.card.closingDay} · Vence ${s.card.dueDay}`}
                        </Text>
                      </View>
                      <View style={{ alignItems: 'flex-end' }}>
                        <Text style={{ color: '#FFFFFF', fontSize: 10.5, opacity: 0.8 }}>
                          {s.invoiceStatus === 'paid' ? 'Fatura paga' : 'Em aberto'}
                        </Text>
                        <Text style={{ color: '#FFFFFF', fontSize: 19, fontWeight: '800' }}>
                          {s.invoiceStatus === 'paid' ? formatBRL(s.totalChargesCents) : formatBRL(s.remainingCents)}
                        </Text>
                      </View>
                    </View>
                  </View>

                  <View style={styles.rowBetween}>
                    <View style={{ paddingHorizontal: 9, paddingVertical: 3.5, borderRadius: 99, backgroundColor: `${stColor}20` }}>
                      <Text style={{ fontSize: 11, fontWeight: '800', color: stColor }}>
                        {invoiceStatusLabel(s.invoiceStatus)}
                      </Text>
                    </View>
                    <Text style={{ fontSize: 11.5, color: p.muted }}>
                      {s.paidCents > 0
                        ? `Pago ${formatBRL(s.paidCents)} de ${formatBRL(s.totalChargesCents)}`
                        : `Total fatura: ${formatBRL(s.totalChargesCents)}`}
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
                    <Text style={{ fontSize: 12, color: p.green, fontWeight: '700' }}>
                      Disponível: {formatBRL(s.availableLimitCents)}
                    </Text>
                    <Text style={{ fontSize: 12, color: p.muted }}>
                      Limite: {formatBRL(s.card.creditLimitCents)} ({pct}%)
                    </Text>
                  </View>

                  {s.payments.length > 0 ? (
                    <View style={[styles.payNote, { backgroundColor: p.surfaceAlt }]}>
                      <CheckCircle2 size={13} color={p.green} />
                      <Text style={{ fontSize: 11.5, color: p.ink, flex: 1 }}>
                        {s.payments.length} pagamento(s) registrado(s) · {formatBRL(s.paidCents)}
                      </Text>
                    </View>
                  ) : null}

                  <View style={styles.rowBetween}>
                    <Text style={{ fontSize: 11.5, color: p.muted }}>
                      Fecha dia {s.card.closingDay} · Vence dia {s.card.dueDay}
                    </Text>
                    {s.remainingCents > 0 ? (
                      <ModernButton
                        p={p}
                        label={s.paidCents > 0 ? 'Pagar restante' : 'Pagar fatura'}
                        compact
                        primary
                        onPress={() => onPayInvoice(s)}
                      />
                    ) : (
                      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                        <Text style={{ fontSize: 12, color: p.blue, fontWeight: '700' }}>Ver fatura</Text>
                        <ChevronRight size={14} color={p.blue} />
                      </View>
                    )}
                  </View>
                </ModernCard>
              );
            })
          )}
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  body: { padding: 14, gap: 12, paddingBottom: 28 },
  title: { fontSize: 22, fontWeight: '800', letterSpacing: -0.4 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  segWrap: { flexDirection: 'row', borderRadius: 14, borderWidth: 1, padding: 4, gap: 4 },
  segBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, height: 36, borderRadius: 10 },
  grid2: { flexDirection: 'row', gap: 10 },
  iconBox: { width: 38, height: 38, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  cardBanner: { borderRadius: 14, padding: 16 },
  chip: { width: 32, height: 22, borderRadius: 5 },
  payNote: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 7, borderRadius: 10 },
});
