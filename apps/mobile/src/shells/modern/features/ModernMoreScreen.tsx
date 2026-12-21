import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { formatBRL, formatShortMonthLabel, type FinanceTransaction } from '@saldo/core';
import type { ModernPalette } from '@saldo/design-tokens';
import {
  useAnalytics,
  useBudgets,
  useCashAccounts,
  useCreditCards,
  useDriveSync,
  useFixedAndInstallments,
  useLedgerRegister,
  useSaldo,
} from '@saldo/shared-hooks';
import { ALLOWS_MOBILE_UI_SWITCH } from '../../../uiVariant';
import { ModernDriveSyncModal } from '../modals/ModernDriveSyncModal';
import { ModernButton } from '../ui/ModernButton';
import { ModernCard } from '../ui/ModernCard';
import { ModernDayBadge } from '../ui/ModernDayBadge';
import { ModernProgressBar } from '../ui/ModernProgressBar';

export type ModernMoreSection = 'fixed' | 'budgets' | 'analytics' | 'assistant' | 'settings';

/** Modern Mobile `Mais` hub covering Fixos, Orçamentos, Análises, Assistente, and Configurações. */
export function ModernMoreScreen({
  p,
  initialSection = 'fixed',
  onNewFixed,
  onNewBudget,
  onEditTx,
  onDeleteTx,
}: {
  p: ModernPalette;
  initialSection?: ModernMoreSection;
  onNewFixed: () => void;
  onNewBudget: () => void;
  onEditTx: (tx: FinanceTransaction) => void;
  onDeleteTx: (tx: FinanceTransaction) => void;
}) {
  const { snapshot, store } = useSaldo();
  const sync = useDriveSync();
  const fixed = useFixedAndInstallments();
  const { togglePaid } = useLedgerRegister();
  const { statuses, deleteBudget } = useBudgets();
  const { totals: cash } = useCashAccounts();
  const { totals: cards } = useCreditCards();
  const { projections, concentration, expenseXRay } = useAnalytics(6);

  const [section, setSection] = useState<ModernMoreSection>(initialSection);
  const [name, setName] = useState(snapshot.displayName ?? '');
  const [aiInput, setAiInput] = useState('');
  const [messages, setMessages] = useState<Array<{ role: 'user' | 'ai'; text: string }>>([]);
  const [syncModalOpen, setSyncModalOpen] = useState(false);

  const askAssistant = (text?: string) => {
    const q = (text ?? aiInput).trim();
    if (!q) return;
    const free = cash.balanceCents - cash.plannedOutflowCents - cards.totalOpenInvoicesCents;
    setMessages((prev) => [
      ...prev,
      { role: 'user', text: q },
      {
        role: 'ai',
        text: `Saldo livre atual: ${formatBRL(free)} (Contas ${formatBRL(cash.balanceCents)} · Faturas ${formatBRL(cards.totalOpenInvoicesCents)}).`,
      },
    ]);
    setAiInput('');
  };

  return (
    <ScrollView contentContainerStyle={styles.body}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
        {([
          ['fixed', 'Fixos'],
          ['budgets', 'Orçamentos'],
          ['analytics', 'Análises'],
          ['assistant', 'Assistente'],
          ['settings', 'Config.'],
        ] as const).map(([id, lbl]) => (
          <ModernButton key={id} p={p} label={lbl} compact primary={section === id} onPress={() => setSection(id)} />
        ))}
      </ScrollView>

      {section === 'fixed' ? (
        <>
          <View style={styles.rowBetween}>
            <Text style={[styles.title, { color: p.ink }]}>Fixos & Parcelados</Text>
            <ModernButton p={p} label="+ Fixo" compact primary onPress={onNewFixed} />
          </View>
          <ModernCard p={p} style={{ gap: 10 }}>
            <Text style={{ fontSize: 12.5, color: p.muted }}>
              Comprometido: <Text style={{ color: p.ink, fontWeight: '800' }}>{formatBRL(fixed.totalCommittedCents)}</Text>
            </Text>
            {fixed.items.map((tx) => (
              <Pressable key={tx.id} onPress={() => onEditTx(tx)} style={[styles.lineItem, { borderBottomColor: p.border }]}>
                <ModernDayBadge p={p} day={Number(tx.dueDate.slice(8, 10))} />
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 13.5, fontWeight: '700', color: p.ink }}>{tx.name}</Text>
                  <Text style={{ fontSize: 11.5, color: p.muted }}>
                    {tx.installmentCount > 1 ? `Parcela ${tx.installmentNumber}/${tx.installmentCount}` : 'Recorrente mensal'}
                  </Text>
                </View>
                <Text style={{ fontSize: 13, fontWeight: '800', color: p.red }}>-{formatBRL(tx.amountCents)}</Text>
                <ModernButton p={p} label={tx.status === 'paid' ? 'Pago' : 'Pagar'} compact primary={tx.status !== 'paid'} onPress={() => void togglePaid(tx)} />
                <Pressable onPress={() => onDeleteTx(tx)} style={{ padding: 4 }}>
                  <Text style={{ color: p.muted }}>✕</Text>
                </Pressable>
              </Pressable>
            ))}
          </ModernCard>
        </>
      ) : null}

      {section === 'budgets' ? (
        <>
          <View style={styles.rowBetween}>
            <Text style={[styles.title, { color: p.ink }]}>Orçamentos</Text>
            <ModernButton p={p} label="+ Meta" compact primary onPress={onNewBudget} />
          </View>
          {statuses.map((s) => {
            const tone = s.status === 'exceeded' ? p.red : s.status === 'warning' ? p.amber : p.green;
            return (
              <ModernCard key={s.budget.id} p={p} style={{ gap: 8 }}>
                <View style={styles.rowBetween}>
                  <Text style={{ fontSize: 15, fontWeight: '800', color: p.ink }}>{s.budget.category}</Text>
                  <Pressable onPress={() => void deleteBudget(s.budget.id)}>
                    <Text style={{ color: p.muted, fontSize: 12 }}>Excluir</Text>
                  </Pressable>
                </View>
                <Text style={{ fontSize: 12.5, color: p.muted }}>
                  Gasto {formatBRL(s.spentCents)} de {formatBRL(s.budget.limitCents)} ({s.usagePercent}%)
                </Text>
                <ModernProgressBar p={p} ratio={s.usagePercent / 100} color={tone} />
              </ModernCard>
            );
          })}
        </>
      ) : null}

      {section === 'analytics' ? (
        <>
          <Text style={[styles.title, { color: p.ink }]}>Análises</Text>
          <ModernCard p={p} style={{ gap: 10 }}>
            <Text style={[styles.subTitle, { color: p.ink }]}>Raio-X (Fixo · Parcelado · Variável)</Text>
            <ModernProgressBar
              p={p}
              ratio={expenseXRay.totalCents > 0 ? expenseXRay.fixedCents / expenseXRay.totalCents : 0}
              secondaryRatio={expenseXRay.totalCents > 0 ? expenseXRay.installmentCents / expenseXRay.totalCents : 0}
              color={p.ink}
              secondaryColor={p.blue}
            />
            <Text style={{ fontSize: 12.5, color: p.muted }}>
              Fixo {formatBRL(expenseXRay.fixedCents)} · Parcelado {formatBRL(expenseXRay.installmentCents)} · Variável {formatBRL(expenseXRay.variableCents)}
            </Text>
          </ModernCard>
          <ModernCard p={p} style={{ gap: 10 }}>
            <Text style={[styles.subTitle, { color: p.ink }]}>Concentração no mês</Text>
            {concentration.buckets.map((b) => (
              <View key={b.label} style={{ gap: 4 }}>
                <View style={styles.rowBetween}>
                  <Text style={{ fontSize: 12.5, color: p.ink }}>{b.label}</Text>
                  <Text style={{ fontSize: 12.5, fontWeight: '700', color: p.ink }}>
                    {formatBRL(b.totalCents)} ({b.percent.toFixed(0)}%)
                  </Text>
                </View>
                <ModernProgressBar p={p} ratio={b.percent / 100} color={p.blue} />
              </View>
            ))}
          </ModernCard>
          <ModernCard p={p} style={{ gap: 8 }}>
            <Text style={[styles.subTitle, { color: p.ink }]}>Projeção (6 meses)</Text>
            {projections.map((row) => (
              <View key={row.monthKey} style={styles.rowBetween}>
                <Text style={{ fontSize: 12.5, fontWeight: '700', color: p.ink }}>{formatShortMonthLabel(row.monthKey)}</Text>
                <Text style={{ fontSize: 12.5, fontWeight: '800', color: row.endBalanceCents >= 0 ? p.green : p.red }}>
                  {formatBRL(row.endBalanceCents)}
                </Text>
              </View>
            ))}
          </ModernCard>
        </>
      ) : null}

      {section === 'assistant' ? (
        <>
          <Text style={[styles.title, { color: p.ink }]}>Assistente financeiro</Text>
          <ModernCard p={p} style={{ gap: 10 }}>
            <Text style={{ fontSize: 13, color: p.muted }}>
              Segure o botão central da barra inferior para falar por voz, ou digite abaixo.
            </Text>
            {messages.map((m, idx) => (
              <View
                key={idx}
                style={{
                  alignSelf: m.role === 'user' ? 'flex-end' : 'flex-start',
                  backgroundColor: m.role === 'user' ? p.primary : p.surfaceAlt,
                  padding: 10,
                  borderRadius: 12,
                  maxWidth: '85%',
                }}
              >
                <Text style={{ color: m.role === 'user' ? p.onPrimary : p.ink, fontSize: 13 }}>{m.text}</Text>
              </View>
            ))}
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <TextInput
                value={aiInput}
                onChangeText={setAiInput}
                placeholder="Pergunte sobre seus gastos..."
                placeholderTextColor={p.muted}
                style={[styles.input, { flex: 1, backgroundColor: p.surfaceAlt, borderColor: p.border, color: p.ink }]}
              />
              <ModernButton p={p} label="Enviar" primary onPress={() => askAssistant()} />
            </View>
          </ModernCard>
        </>
      ) : null}

      {section === 'settings' ? (
        <>
          <Text style={[styles.title, { color: p.ink }]}>Configurações</Text>
          <ModernCard p={p} style={{ gap: 10 }}>
            <Text style={[styles.subTitle, { color: p.ink }]}>Aparência & Interface</Text>
            <ModernButton
              p={p}
              label={p.dark ? 'Tema: Escuro → Claro' : 'Tema: Claro → Escuro'}
              onPress={() => void store.updateAppearance({ themeMode: p.dark ? 'light' : 'dark' })}
            />
            {ALLOWS_MOBILE_UI_SWITCH ? (
              <ModernButton
                p={p}
                label="Alternar para Interface Classic"
                primary
                onPress={() => void store.updateAppearance({ mobileUiStyle: 'classic' })}
              />
            ) : null}
            <ModernButton
              p={p}
              label={snapshot.ai.voiceEnabled ? 'Voz (Hold-to-Talk): Ativada' : 'Voz: Desativada'}
              onPress={() => void store.updateAISettings({ voiceEnabled: !snapshot.ai.voiceEnabled })}
            />
          </ModernCard>

          <ModernCard p={p} style={{ gap: 10 }}>
            <Text style={[styles.subTitle, { color: p.ink }]}>Sincronização Google Drive (E2EE)</Text>
            <Text style={{ fontSize: 12.5, color: p.muted }}>
              {sync.enabled
                ? `Conta: ${sync.accountEmail ?? 'Google Drive'} · Status: ${sync.status}`
                : 'Seus dados ficam apenas neste aparelho. Conecte sua conta Google para sincronizar com segurança entre celular e computador.'}
            </Text>
            {sync.errorMessage ? <Text style={{ color: p.red, fontSize: 12 }}>{sync.errorMessage}</Text> : null}
            {!sync.enabled ? (
              <ModernButton p={p} label="Conectar Google Drive" primary onPress={() => setSyncModalOpen(true)} />
            ) : (
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <ModernButton p={p} label="Sincronizar" primary compact onPress={() => void sync.syncNow()} />
                <ModernButton p={p} label="Desconectar" danger compact onPress={() => void sync.disconnect()} />
              </View>
            )}
          </ModernCard>

          <ModernCard p={p} style={{ gap: 10 }}>
            <Text style={[styles.subTitle, { color: p.ink }]}>Perfil local</Text>
            <TextInput
              value={name}
              onChangeText={setName}
              style={[styles.input, { backgroundColor: p.surfaceAlt, borderColor: p.border, color: p.ink }]}
            />
            <ModernButton p={p} label="Salvar nome" primary onPress={() => void store.saveDisplayName(name)} />
          </ModernCard>

          <ModernButton p={p} label="Resetar todos os dados" danger onPress={() => void store.factoryReset()} />
        </>
      ) : null}
      {syncModalOpen ? (
        <ModernDriveSyncModal
          p={p}
          onClose={() => setSyncModalOpen(false)}
          onConnect={(pass, allow) => sync.connect(pass, allow)}
        />
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  body: { padding: 16, gap: 14, paddingBottom: 28 },
  title: { fontSize: 20, fontWeight: '800' },
  subTitle: { fontSize: 15, fontWeight: '800' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  lineItem: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingBottom: 10, borderBottomWidth: 1 },
  input: { height: 40, paddingHorizontal: 12, borderRadius: 12, borderWidth: 1, fontSize: 13.5 },
});
