import { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  accountKindLabel,
  formatBRL,
  formatMonthLabel,
  formatShortDate,
} from '@saldo/core';
import {
  modernDarkPalette,
  modernLightPalette,
} from '@saldo/design-tokens';
import {
  useAgendaView,
  useCashAccounts,
  useCreditCards,
  useLedgerRegister,
  useSaldo,
} from '@saldo/shared-hooks';

type MobileModernTab = 'home' | 'extrato' | 'accounts' | 'settings';
type VoiceState = 'idle' | 'listening' | 'processing';

/**
 * Isolated Modern Mobile Shell (React Native) featuring:
 * - Free-to-Spend dark hero card
 * - Option 3 full-info Account Category Cards (no per-card launch button)
 * - Option 2 Rich Credit Cards (limit, open invoice, usage bar)
 * - Option 1 Bottom Bar with Hold-to-Talk Microphone (listening pulse + inline loader)
 */
export function ModernMobileShell() {
  const { snapshot, store, month } = useSaldo();
  const { overviews, totals: cash } = useCashAccounts();
  const { summaries: cards, totals: cardTotals } = useCreditCards();
  const { monthTransactions } = useLedgerRegister();
  const agenda = useAgendaView(monthTransactions);

  const [tab, setTab] = useState<MobileModernTab>('home');
  const [voiceState, setVoiceState] = useState<VoiceState>('idle');

  const p = snapshot.appearance.themeMode === 'dark' ? modernDarkPalette : modernLightPalette;
  const freeToSpend = cash.balanceCents - cash.plannedOutflowCents - cardTotals.totalOpenInvoicesCents;

  const handleVoiceRelease = () => {
    if (voiceState !== 'listening') return;
    setVoiceState('processing');
    setTimeout(() => setVoiceState('idle'), 900);
  };

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: p.bg }]}>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 16, gap: 14 }}>
        <Text style={[styles.greeting, { color: p.ink }]}>
          Olá, {snapshot.displayName ?? 'Usuário'} · {formatMonthLabel(month)}
        </Text>

        {tab === 'home' && (
          <>
            <View style={[styles.hero, { backgroundColor: p.heroBg, borderColor: p.border }]}>
              <Text style={{ color: '#94A3B8', fontSize: 12 }}>Livre para gastar</Text>
              <Text style={{ color: p.heroInk, fontSize: 28, fontWeight: '800', marginTop: 4 }}>
                {formatBRL(freeToSpend)}
              </Text>
              <Text style={{ color: '#94A3B8', fontSize: 11.5, marginTop: 6 }}>
                Contas {formatBRL(cash.balanceCents)} · Faturas {formatBRL(cardTotals.totalOpenInvoicesCents)}
              </Text>
            </View>

            {/* Option 2 Rich Credit Cards */}
            {cards.map((s) => {
              const pct = Math.min(100, Math.round(s.usageRatio * 100));
              return (
                <View key={s.card.id} style={[styles.card, { backgroundColor: p.surface, borderColor: p.border }]}>
                  <Text style={[styles.cardTitle, { color: p.ink }]}>
                    {s.card.name}{s.card.lastFourDigits ? ` · •••• ${s.card.lastFourDigits}` : ''}
                  </Text>
                  <Text style={{ color: p.muted, fontSize: 11.5 }}>
                    Fecha dia {s.card.closingDay} · Vence dia {s.card.dueDay} · {pct}% do limite
                  </Text>
                  <View style={styles.splitRow}>
                    <Text style={{ color: p.red, fontWeight: '700', fontSize: 15 }}>Fatura {formatBRL(s.remainingCents)}</Text>
                    <Text style={{ color: p.green, fontWeight: '700', fontSize: 14 }}>Disp. {formatBRL(s.availableLimitCents)}</Text>
                  </View>
                </View>
              );
            })}
          </>
        )}

        {tab === 'accounts' &&
          overviews.map((o) => (
            <View key={o.account.id} style={[styles.card, { backgroundColor: p.surface, borderColor: p.border }]}>
              <Text style={{ color: p.muted, fontSize: 11, fontWeight: '700' }}>
                {accountKindLabel(o.account.kind).toUpperCase()}
              </Text>
              <Text style={[styles.cardTitle, { color: p.ink }]}>{o.account.name}</Text>
              <Text style={{ color: p.ink, fontSize: 22, fontWeight: '800', marginTop: 4 }}>
                {formatBRL(o.currentBalanceCents)}
              </Text>
              <Text style={{ color: p.blue, fontSize: 12 }}>
                Projetado no mês: {formatBRL(o.projectedBalanceCents)}
              </Text>
            </View>
          ))}

        {tab === 'extrato' && (
          <>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Pressable
                onPress={() => agenda.setViewMode('list')}
                style={[styles.pill, { backgroundColor: agenda.viewMode === 'list' ? p.primary : p.surface, borderColor: p.border }]}
              >
                <Text style={{ color: agenda.viewMode === 'list' ? p.onPrimary : p.ink, fontWeight: '600' }}>Lista</Text>
              </Pressable>
              <Pressable
                onPress={() => agenda.setViewMode('agenda')}
                style={[styles.pill, { backgroundColor: agenda.viewMode === 'agenda' ? p.primary : p.surface, borderColor: p.border }]}
              >
                <Text style={{ color: agenda.viewMode === 'agenda' ? p.onPrimary : p.ink, fontWeight: '600' }}>Agenda</Text>
              </Pressable>
            </View>
            {monthTransactions.map((tx) => (
              <View key={tx.id} style={[styles.card, { backgroundColor: p.surface, borderColor: p.border }]}>
                <View style={styles.splitRow}>
                  <Text style={[styles.cardTitle, { color: p.ink }]}>{tx.name}</Text>
                  <Text style={{ color: tx.type === 'income' ? p.green : p.red, fontWeight: '700' }}>
                    {tx.type === 'income' ? '+' : '-'}{formatBRL(tx.amountCents)}
                  </Text>
                </View>
                <Text style={{ color: p.muted, fontSize: 12 }}>{tx.category} · {formatShortDate(tx.date)}</Text>
              </View>
            ))}
          </>
        )}

        {tab === 'settings' && (
          <View style={{ gap: 10 }}>
            <Pressable
              onPress={() => void store.updateAppearance({ mobileUiStyle: 'classic' })}
              style={[styles.cta, { backgroundColor: p.primary }]}
            >
              <Text style={{ color: p.onPrimary, fontWeight: '700' }}>Alternar para Interface Classic</Text>
            </Pressable>
            <Pressable
              onPress={() => void store.updateAppearance({ themeMode: p.dark ? 'light' : 'dark' })}
              style={[styles.cta, { backgroundColor: p.surface, borderWidth: 1, borderColor: p.border }]}
            >
              <Text style={{ color: p.ink, fontWeight: '600' }}>Alternar Tema ({p.dark ? 'Escuro' : 'Claro'})</Text>
            </Pressable>
          </View>
        )}
      </ScrollView>

      {/* Option 1 Bottom Bar with Integrated Hold-to-Talk Microphone */}
      <View style={[styles.bottomBar, { backgroundColor: p.surface, borderTopColor: p.border }]}>
        <Pressable onPress={() => setTab('home')} style={styles.navBtn}>
          <Text style={{ fontSize: 11.5, fontWeight: tab === 'home' ? '700' : '500', color: tab === 'home' ? p.ink : p.muted }}>Início</Text>
        </Pressable>
        <Pressable onPress={() => setTab('extrato')} style={styles.navBtn}>
          <Text style={{ fontSize: 11.5, fontWeight: tab === 'extrato' ? '700' : '500', color: tab === 'extrato' ? p.ink : p.muted }}>Extrato</Text>
        </Pressable>
        <Pressable
          onPressIn={() => setVoiceState('listening')}
          onPressOut={handleVoiceRelease}
          style={[
            styles.micFab,
            {
              backgroundColor:
                voiceState === 'listening' ? p.red : voiceState === 'processing' ? p.blue : p.primary,
            },
          ]}
        >
          {voiceState === 'processing' ? (
            <ActivityIndicator color="#FFFFFF" size="small" />
          ) : (
            <Text style={{ color: voiceState === 'idle' ? p.onPrimary : '#FFFFFF', fontWeight: '800', fontSize: 16 }}>
              {voiceState === 'listening' ? '●' : '🎙'}
            </Text>
          )}
        </Pressable>
        <Pressable onPress={() => setTab('accounts')} style={styles.navBtn}>
          <Text style={{ fontSize: 11.5, fontWeight: tab === 'accounts' ? '700' : '500', color: tab === 'accounts' ? p.ink : p.muted }}>Contas</Text>
        </Pressable>
        <Pressable onPress={() => setTab('settings')} style={styles.navBtn}>
          <Text style={{ fontSize: 11.5, fontWeight: tab === 'settings' ? '700' : '500', color: tab === 'settings' ? p.ink : p.muted }}>Config.</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  greeting: { fontSize: 15, fontWeight: '700' },
  hero: { borderRadius: 16, padding: 20, borderWidth: 1 },
  card: { borderRadius: 14, padding: 16, borderWidth: 1, gap: 4 },
  cardTitle: { fontSize: 15, fontWeight: '700' },
  splitRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 6 },
  pill: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 12, borderWidth: 1 },
  cta: { height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  bottomBar: { flexDirection: 'row', alignItems: 'center', borderTopWidth: 1, paddingVertical: 10, paddingHorizontal: 8 },
  navBtn: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  micFab: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center', marginTop: -14 },
});
