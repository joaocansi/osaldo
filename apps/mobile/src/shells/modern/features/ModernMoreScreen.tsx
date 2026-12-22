import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import {
  AlertTriangle,
  ArrowLeft,
  BarChart3,
  CalendarClock,
  ChevronRight,
  Cloud,
  Cpu,
  Mic,
  Palette,
  PieChart,
  Plus,
  RefreshCw,
  Send,
  Settings,
  Sparkles,
  Trash2,
  User,
} from 'lucide-react-native';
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
import { confirmDestructiveAction } from '../../../adapters/mobile-confirm';
import { ALLOWS_MOBILE_UI_SWITCH } from '../../../uiVariant';
import { ModernDriveSyncModal } from '../modals/ModernDriveSyncModal';
import { ModernButton } from '../ui/ModernButton';
import { ModernCard } from '../ui/ModernCard';
import { ModernCategoryIcon } from '../ui/ModernCategoryIcons';
import { ModernDayBadge } from '../ui/ModernDayBadge';
import { ModernProgressBar } from '../ui/ModernProgressBar';

export type ModernMoreSection =
  | 'hub'
  | 'fixed'
  | 'budgets'
  | 'analytics'
  | 'assistant'
  | 'settings';

const DAY_LABELS = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'] as const;

/**
 * Modern Mobile `Mais` Hub & sub-screens (Fixos, Orçamentos, Análises, Assistente,
 * and Configurações) with rich icon cards and full Desktop Modern visual parity.
 */
export function ModernMoreScreen({
  p,
  initialSection = 'hub',
  onSectionChange,
  onNewFixed,
  onNewBudget,
  onEditTx,
  onDeleteTx,
}: {
  p: ModernPalette;
  initialSection?: ModernMoreSection;
  onSectionChange?: (sec: ModernMoreSection) => void;
  onNewFixed: () => void;
  onNewBudget: () => void;
  onEditTx: (tx: FinanceTransaction) => void;
  onDeleteTx: (tx: FinanceTransaction) => void;
}) {
  const { snapshot, store } = useSaldo();
  const sync = useDriveSync();
  const fixed = useFixedAndInstallments();
  const { togglePaid, accountById, monthTransactions } = useLedgerRegister();
  const { statuses, deleteBudget } = useBudgets();
  const { totals: cash } = useCashAccounts();
  const { totals: cards } = useCreditCards();
  const { projections, concentration, expenseXRay } = useAnalytics(6);

  const [section, setSection] = useState<ModernMoreSection>(initialSection);
  const [name, setName] = useState(snapshot.displayName ?? '');
  const [endpoint, setEndpoint] = useState(snapshot.ai.endpoint);
  const [model, setModel] = useState(snapshot.ai.model);
  const [apiKey, setApiKey] = useState('');
  const [aiInput, setAiInput] = useState('');
  const [messages, setMessages] = useState<Array<{ role: 'user' | 'ai'; text: string }>>([]);
  const [syncModalOpen, setSyncModalOpen] = useState(false);

  useEffect(() => {
    setSection(initialSection);
  }, [initialSection]);

  const navigate = (next: ModernMoreSection) => {
    setSection(next);
    onSectionChange?.(next);
  };

  const askAssistant = (text?: string) => {
    const q = (text ?? aiInput).trim();
    if (!q) return;
    const free = cash.balanceCents - cash.plannedOutflowCents - cards.totalOpenInvoicesCents;
    setMessages((prev) => [
      ...prev,
      { role: 'user', text: q },
      {
        role: 'ai',
        text: `Saldo livre atual: ${formatBRL(free)} (Contas ${formatBRL(cash.balanceCents)} · Saídas no mês ${formatBRL(cash.totalMonthExpenseCents)} · Faturas ${formatBRL(cards.totalOpenInvoicesCents)}).`,
      },
    ]);
    setAiInput('');
  };

  // Compute weekday spending distribution matching Desktop Modern Análises
  const weekdayTotals = [0, 0, 0, 0, 0, 0, 0];
  for (const tx of monthTransactions) {
    if (tx.type !== 'expense') continue;
    const d = new Date(`${tx.date}T12:00:00`);
    const idx = (d.getDay() + 6) % 7;
    weekdayTotals[idx] = (weekdayTotals[idx] ?? 0) + tx.amountCents;
  }
  const maxWeekday = Math.max(1, ...weekdayTotals);

  const totalBudgetLimit = statuses.reduce((acc, s) => acc + s.budget.limitCents, 0);
  const totalBudgetSpent = statuses.reduce((acc, s) => acc + s.spentCents, 0);
  const fixedPaidCents = fixed.items
    .filter((t) => t.status === 'paid')
    .reduce((acc, t) => acc + t.amountCents, 0);
  const fixedPendingCents = Math.max(0, fixed.totalCommittedCents - fixedPaidCents);

  const HUB_ITEMS: Array<{
    id: ModernMoreSection;
    title: string;
    subtitle: string;
    badge?: string;
    Icon: typeof Settings;
  }> = [
    { id: 'fixed', title: 'Fixos & Parcelados', subtitle: 'Recorrentes mensais e parcelas', badge: `${fixed.items.length}`, Icon: CalendarClock },
    { id: 'budgets', title: 'Orçamentos', subtitle: 'Metas por categoria no mês', badge: `${statuses.length}`, Icon: PieChart },
    { id: 'analytics', title: 'Análises', subtitle: 'Raio-X, concentração e evolução', Icon: BarChart3 },
    { id: 'assistant', title: 'Assistente', subtitle: 'Perguntas e comandos rápidos', Icon: Sparkles },
    { id: 'settings', title: 'Configurações', subtitle: 'Tema, Interface Classic/Moderna, Drive e IA', Icon: Settings },
  ];

  return (
    <ScrollView contentContainerStyle={styles.body}>
      {section !== 'hub' ? (
        <Pressable onPress={() => navigate('hub')} style={styles.backRow}>
          <ArrowLeft size={16} color={p.muted} />
          <Text style={{ fontSize: 13, fontWeight: '700', color: p.muted }}>Voltar para Mais</Text>
        </Pressable>
      ) : null}

      {section === 'hub' ? (
        <>
          <Text style={[styles.title, { color: p.ink }]}>Mais</Text>
          <View style={{ gap: 10 }}>
            {HUB_ITEMS.map(({ id, title, subtitle, badge, Icon }) => (
              <ModernCard key={id} p={p} onPress={() => navigate(id)} style={styles.hubCard}>
                <View style={[styles.hubIcon, { backgroundColor: p.surfaceAlt }]}>
                  <Icon size={20} color={p.ink} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 15, fontWeight: '800', color: p.ink }}>{title}</Text>
                  <Text style={{ fontSize: 12, color: p.muted, marginTop: 2 }}>{subtitle}</Text>
                </View>
                {badge ? (
                  <View style={[styles.badgePill, { backgroundColor: p.surfaceAlt }]}>
                    <Text style={{ fontSize: 12, fontWeight: '800', color: p.ink }}>{badge}</Text>
                  </View>
                ) : null}
                <ChevronRight size={16} color={p.muted} />
              </ModernCard>
            ))}
          </View>
        </>
      ) : null}

      {section === 'fixed' ? (
        <>
          <View style={styles.rowBetween}>
            <Text style={[styles.title, { color: p.ink }]}>Fixos & Parcelados</Text>
            <ModernButton
              p={p}
              label="Novo fixo"
              icon={<Plus size={14} color={p.onPrimary} />}
              compact
              primary
              onPress={onNewFixed}
            />
          </View>
          <View style={styles.grid3}>
            <ModernCard p={p} style={{ flex: 1, padding: 12 }}>
              <Text style={{ fontSize: 11, color: p.muted }}>Comprometido</Text>
              <Text numberOfLines={1} style={{ fontSize: 14.5, fontWeight: '800', color: p.ink, marginTop: 3 }}>
                {formatBRL(fixed.totalCommittedCents)}
              </Text>
            </ModernCard>
            <ModernCard p={p} style={{ flex: 1, padding: 12 }}>
              <Text style={{ fontSize: 11, color: p.muted }}>Já pago</Text>
              <Text numberOfLines={1} style={{ fontSize: 14.5, fontWeight: '800', color: p.green, marginTop: 3 }}>
                {formatBRL(fixedPaidCents)}
              </Text>
            </ModernCard>
            <ModernCard p={p} style={{ flex: 1, padding: 12 }}>
              <Text style={{ fontSize: 11, color: p.muted }}>Falta pagar</Text>
              <Text numberOfLines={1} style={{ fontSize: 14.5, fontWeight: '800', color: p.amber, marginTop: 3 }}>
                {formatBRL(fixedPendingCents)}
              </Text>
            </ModernCard>
          </View>
          <ModernCard p={p} style={{ gap: 10 }}>
            {fixed.items.length === 0 ? (
              <Text style={{ fontSize: 13, color: p.muted, textAlign: 'center', paddingVertical: 14 }}>
                Nenhum fixo ou parcelado neste mês.
              </Text>
            ) : (
              fixed.items.map((tx) => (
                <Pressable key={tx.id} onPress={() => onEditTx(tx)} style={[styles.lineItem, { borderBottomColor: p.border }]}>
                  <ModernDayBadge p={p} day={Number(tx.dueDate.slice(8, 10))} />
                  <View style={{ flex: 1 }}>
                    <Text numberOfLines={1} style={{ fontSize: 13.5, fontWeight: '700', color: p.ink }}>{tx.name}</Text>
                    <Text numberOfLines={1} style={{ fontSize: 11.5, color: p.muted }}>
                      {tx.installmentCount > 1 ? `Parcela ${tx.installmentNumber}/${tx.installmentCount}` : 'Recorrente mensal'}
                      {' · '}
                      {accountById.get(tx.accountId)?.name ?? 'Conta removida'}
                    </Text>
                  </View>
                  <Text style={{ fontSize: 13, fontWeight: '800', color: p.red }}>-{formatBRL(tx.amountCents)}</Text>
                  <ModernButton p={p} label={tx.status === 'paid' ? 'Pago' : 'Pagar'} compact primary={tx.status !== 'paid'} onPress={() => void togglePaid(tx)} />
                  <Pressable onPress={() => onDeleteTx(tx)} style={{ padding: 3 }}>
                    <Trash2 size={14} color={p.muted} />
                  </Pressable>
                </Pressable>
              ))
            )}
          </ModernCard>
        </>
      ) : null}

      {section === 'budgets' ? (
        <>
          <View style={styles.rowBetween}>
            <Text style={[styles.title, { color: p.ink }]}>Orçamentos</Text>
            <ModernButton
              p={p}
              label="Nova meta"
              icon={<Plus size={14} color={p.onPrimary} />}
              compact
              primary
              onPress={onNewBudget}
            />
          </View>
          <View style={styles.grid2}>
            <ModernCard p={p} style={{ flex: 1, padding: 14 }}>
              <Text style={{ fontSize: 11.5, color: p.muted }}>Limite planejado</Text>
              <Text style={{ fontSize: 17, fontWeight: '800', color: p.ink, marginTop: 3 }}>
                {formatBRL(totalBudgetLimit)}
              </Text>
            </ModernCard>
            <ModernCard p={p} style={{ flex: 1, padding: 14 }}>
              <Text style={{ fontSize: 11.5, color: p.muted }}>Margem restante</Text>
              <Text style={{ fontSize: 17, fontWeight: '800', color: totalBudgetLimit - totalBudgetSpent >= 0 ? p.green : p.red, marginTop: 3 }}>
                {formatBRL(totalBudgetLimit - totalBudgetSpent)}
              </Text>
            </ModernCard>
          </View>
          {statuses.length === 0 ? (
            <ModernCard p={p} style={{ alignItems: 'center', paddingVertical: 22 }}>
              <Text style={{ fontSize: 13, color: p.muted }}>Nenhuma meta mensal cadastrada.</Text>
            </ModernCard>
          ) : (
            statuses.map((s) => {
              const tone = s.status === 'exceeded' ? p.red : s.status === 'warning' ? p.amber : p.green;
              const statusTxt = s.status === 'exceeded' ? 'Estourado' : s.status === 'warning' ? 'Atenção' : 'OK';
              const rest = s.budget.limitCents - s.spentCents;
              return (
                <ModernCard key={s.budget.id} p={p} style={{ gap: 10 }}>
                  <View style={styles.rowBetween}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                      <View style={[styles.catBadge, { backgroundColor: p.surfaceAlt }]}>
                        <ModernCategoryIcon category={s.budget.category} size={16} color={p.muted} />
                      </View>
                      <Text style={{ fontSize: 15, fontWeight: '800', color: p.ink }}>{s.budget.category}</Text>
                    </View>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                      <View style={{ paddingHorizontal: 8, paddingVertical: 3, borderRadius: 99, backgroundColor: `${tone}1E` }}>
                        <Text style={{ fontSize: 11, fontWeight: '800', color: tone }}>{statusTxt}</Text>
                      </View>
                      <Pressable onPress={() => void deleteBudget(s.budget.id)} style={{ padding: 4 }}>
                        <Trash2 size={14} color={p.muted} />
                      </Pressable>
                    </View>
                  </View>
                  <View style={styles.rowBetween}>
                    <Text style={{ fontSize: 12, color: p.muted }}>
                      Gasto <Text style={{ color: p.ink, fontWeight: '700' }}>{formatBRL(s.spentCents)}</Text>
                    </Text>
                    <Text style={{ fontSize: 12, color: p.muted }}>
                      Limite <Text style={{ color: p.ink, fontWeight: '700' }}>{formatBRL(s.budget.limitCents)}</Text>
                    </Text>
                  </View>
                  <ModernProgressBar p={p} ratio={s.usagePercent / 100} color={tone} />
                  <Text style={{ fontSize: 12, fontWeight: '700', color: tone }}>
                    {rest >= 0 ? `Restam ${formatBRL(rest)} (${s.usagePercent}%)` : `Excedeu ${formatBRL(Math.abs(rest))} (${s.usagePercent}%)`}
                  </Text>
                </ModernCard>
              );
            })
          )}
        </>
      ) : null}

      {section === 'analytics' ? (
        <>
          <Text style={[styles.title, { color: p.ink }]}>Análises</Text>
          <View style={styles.grid2}>
            <ModernCard p={p} style={{ flex: 1, padding: 14 }}>
              <Text style={{ fontSize: 11.5, color: p.muted }}>Patrimônio líquido</Text>
              <Text numberOfLines={1} style={{ fontSize: 17, fontWeight: '800', color: p.ink, marginTop: 3 }}>
                {formatBRL(cash.balanceCents - cards.totalOpenInvoicesCents)}
              </Text>
            </ModernCard>
            <ModernCard p={p} style={{ flex: 1, padding: 14 }}>
              <Text style={{ fontSize: 11.5, color: p.muted }}>Comprometimento fixo</Text>
              <Text style={{ fontSize: 17, fontWeight: '800', color: p.amber, marginTop: 3 }}>
                {expenseXRay.totalCents > 0
                  ? `${Math.round(((expenseXRay.fixedCents + expenseXRay.installmentCents) / expenseXRay.totalCents) * 100)}%`
                  : '0%'}
              </Text>
            </ModernCard>
          </View>

          <ModernCard p={p} style={{ gap: 10 }}>
            <View style={styles.rowBetween}>
              <Text style={[styles.subTitle, { color: p.ink }]}>Raio-X dos gastos</Text>
              <Text style={{ fontSize: 13.5, fontWeight: '800', color: p.ink }}>{formatBRL(expenseXRay.totalCents)}</Text>
            </View>
            <ModernProgressBar
              p={p}
              ratio={expenseXRay.totalCents > 0 ? expenseXRay.fixedCents / expenseXRay.totalCents : 0}
              secondaryRatio={expenseXRay.totalCents > 0 ? expenseXRay.installmentCents / expenseXRay.totalCents : 0}
              color={p.ink}
              secondaryColor={p.blue}
            />
            <View style={styles.grid3}>
              <View style={[styles.miniPillCard, { backgroundColor: p.surfaceAlt }]}>
                <Text style={{ fontSize: 11, color: p.muted }}>Fixo</Text>
                <Text numberOfLines={1} style={{ fontSize: 12.5, fontWeight: '800', color: p.ink, marginTop: 2 }}>{formatBRL(expenseXRay.fixedCents)}</Text>
              </View>
              <View style={[styles.miniPillCard, { backgroundColor: p.surfaceAlt }]}>
                <Text style={{ fontSize: 11, color: p.muted }}>Parcelado</Text>
                <Text numberOfLines={1} style={{ fontSize: 12.5, fontWeight: '800', color: p.blue, marginTop: 2 }}>{formatBRL(expenseXRay.installmentCents)}</Text>
              </View>
              <View style={[styles.miniPillCard, { backgroundColor: p.surfaceAlt }]}>
                <Text style={{ fontSize: 11, color: p.muted }}>Variável</Text>
                <Text numberOfLines={1} style={{ fontSize: 12.5, fontWeight: '800', color: p.ink, marginTop: 2 }}>{formatBRL(expenseXRay.variableCents)}</Text>
              </View>
            </View>
          </ModernCard>

          <ModernCard p={p} style={{ gap: 10 }}>
            <Text style={[styles.subTitle, { color: p.ink }]}>Concentração de gastos no mês</Text>
            {concentration.buckets.map((b) => (
              <View key={b.label} style={{ gap: 5 }}>
                <View style={styles.rowBetween}>
                  <Text style={{ fontSize: 12.5, fontWeight: '600', color: p.ink }}>{b.label}</Text>
                  <Text style={{ fontSize: 12.5, fontWeight: '700', color: p.ink }}>
                    {formatBRL(b.totalCents)} ({b.percent.toFixed(1)}%)
                  </Text>
                </View>
                <ModernProgressBar p={p} ratio={b.percent / 100} color={p.blue} />
              </View>
            ))}
          </ModernCard>

          {/* Gastos por dia da semana (matching Desktop Modern bar chart!) */}
          <ModernCard p={p} style={{ gap: 12 }}>
            <Text style={[styles.subTitle, { color: p.ink }]}>Gastos por dia da semana</Text>
            <View style={styles.weekChart}>
              {DAY_LABELS.map((lbl, idx) => {
                const val = weekdayTotals[idx] ?? 0;
                const h = Math.max(8, Math.round((val / maxWeekday) * 84));
                return (
                  <View key={lbl} style={styles.weekCol}>
                    <View style={styles.weekBarSlot}>
                      <View
                        style={[
                          styles.weekBar,
                          { height: h, backgroundColor: val > 0 ? p.blue : p.surfaceAlt },
                        ]}
                      />
                    </View>
                    <Text style={{ fontSize: 11, color: p.muted, fontWeight: '600' }}>{lbl}</Text>
                  </View>
                );
              })}
            </View>
          </ModernCard>

          <ModernCard p={p} style={{ gap: 8 }}>
            <Text style={[styles.subTitle, { color: p.ink }]}>Evolução (6 meses)</Text>
            {projections.map((row) => (
              <View key={row.monthKey} style={[styles.rowBetween, { paddingVertical: 4 }]}>
                <Text style={{ fontSize: 13, fontWeight: '700', color: p.ink }}>{formatShortMonthLabel(row.monthKey)}</Text>
                <Text style={{ fontSize: 13, fontWeight: '800', color: row.endBalanceCents >= 0 ? p.green : p.red }}>
                  {formatBRL(row.endBalanceCents)}
                </Text>
              </View>
            ))}
          </ModernCard>
        </>
      ) : null}

      {section === 'assistant' ? (
        <>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Sparkles size={20} color={p.ink} />
            <Text style={[styles.title, { color: p.ink }]}>Assistente</Text>
          </View>
          <ModernCard p={p} style={{ gap: 10 }}>
            <Text style={{ fontSize: 12.5, color: p.muted }}>
              Segure o botão central da barra inferior para falar por voz, ou escolha uma pergunta abaixo.
            </Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
              {['Quanto posso gastar?', 'Resumo do mês', 'Minhas faturas'].map((chip) => (
                <ModernButton key={chip} p={p} label={chip} compact onPress={() => askAssistant(chip)} />
              ))}
            </View>
            {messages.map((m, idx) => (
              <View
                key={idx}
                style={{
                  alignSelf: m.role === 'user' ? 'flex-end' : 'flex-start',
                  backgroundColor: m.role === 'user' ? p.primary : p.surfaceAlt,
                  padding: 11,
                  borderRadius: 14,
                  maxWidth: '88%',
                }}
              >
                <Text style={{ color: m.role === 'user' ? p.onPrimary : p.ink, fontSize: 13 }}>{m.text}</Text>
              </View>
            ))}
            <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
              <TextInput
                value={aiInput}
                onChangeText={setAiInput}
                placeholder="Pergunte sobre seus gastos..."
                placeholderTextColor={p.muted}
                style={[styles.input, { flex: 1, backgroundColor: p.surfaceAlt, borderColor: p.border, color: p.ink }]}
              />
              <ModernButton
                p={p}
                label="Enviar"
                icon={<Send size={13} color={p.onPrimary} />}
                primary
                compact
                onPress={() => askAssistant()}
              />
            </View>
          </ModernCard>
        </>
      ) : null}

      {section === 'settings' ? (
        <>
          <Text style={[styles.title, { color: p.ink }]}>Configurações</Text>

          <ModernCard p={p} style={{ gap: 12 }}>
            <View style={styles.cardHeaderIcon}>
              <Palette size={16} color={p.ink} />
              <Text style={[styles.subTitle, { color: p.ink }]}>Aparência & Interface</Text>
            </View>
            <View style={styles.rowBetween}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 13.5, fontWeight: '700', color: p.ink }}>Modo escuro</Text>
                <Text style={{ fontSize: 11.5, color: p.muted }}>Alterna entre tema Claro e Escuro</Text>
              </View>
              <Switch
                value={p.dark}
                onValueChange={(next) =>
                  void store.updateAppearance({ themeMode: next ? 'dark' : 'light' })
                }
                trackColor={{ false: p.border, true: p.blue }}
              />
            </View>
            {ALLOWS_MOBILE_UI_SWITCH ? (
              <View style={[styles.rowBetween, { paddingTop: 10, borderTopWidth: 1, borderTopColor: p.border }]}>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 13.5, fontWeight: '700', color: p.ink }}>Interface Mobile</Text>
                  <Text style={{ fontSize: 11.5, color: p.muted }}>Alternar entre Classic e Moderna</Text>
                </View>
                <View style={{ flexDirection: 'row', gap: 6 }}>
                  <ModernButton
                    p={p}
                    label="Classic"
                    compact
                    onPress={() => void store.updateAppearance({ mobileUiStyle: 'classic' })}
                  />
                  <ModernButton
                    p={p}
                    label="Moderna"
                    primary
                    compact
                    onPress={() => void store.updateAppearance({ mobileUiStyle: 'modern' })}
                  />
                </View>
              </View>
            ) : null}
            <View style={[styles.rowBetween, { paddingTop: 10, borderTopWidth: 1, borderTopColor: p.border }]}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
                <Mic size={15} color={p.muted} />
                <View>
                  <Text style={{ fontSize: 13.5, fontWeight: '700', color: p.ink }}>Captura por voz</Text>
                  <Text style={{ fontSize: 11.5, color: p.muted }}>Segurar botão + para falar</Text>
                </View>
              </View>
              <Switch
                value={snapshot.ai.voiceEnabled}
                onValueChange={(next) =>
                  void store.updateAISettings({ voiceEnabled: next })
                }
                trackColor={{ false: p.border, true: p.blue }}
              />
            </View>
          </ModernCard>

          <ModernCard p={p} style={{ gap: 10 }}>
            <View style={styles.rowBetween}>
              <View style={styles.cardHeaderIcon}>
                <Cloud size={16} color={p.ink} />
                <Text style={[styles.subTitle, { color: p.ink }]}>Google Drive (E2EE)</Text>
              </View>
              <Text style={{ fontSize: 11.5, fontWeight: '800', color: sync.enabled ? p.green : p.blue }}>
                {sync.enabled ? 'Conectado' : 'Desconectado'}
              </Text>
            </View>
            <Text style={{ fontSize: 12.5, color: p.muted, lineHeight: 18 }}>
              {sync.enabled
                ? `Conta: ${sync.accountEmail ?? 'Google Drive'} · Status: ${sync.status}`
                : 'Seus dados ficam apenas neste dispositivo. Conecte sua conta Google para sincronizar com segurança entre computador e celular.'}
            </Text>
            {sync.errorMessage ? <Text style={{ color: p.red, fontSize: 12 }}>{sync.errorMessage}</Text> : null}
            {!sync.enabled ? (
              <ModernButton
                p={p}
                label="Conectar Google Drive"
                icon={<Cloud size={14} color={p.onPrimary} />}
                primary
                onPress={() => setSyncModalOpen(true)}
              />
            ) : (
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <ModernButton
                  p={p}
                  label="Sincronizar"
                  icon={<RefreshCw size={14} color={p.onPrimary} />}
                  primary
                  compact
                  onPress={() => void sync.syncNow()}
                />
                <ModernButton
                  p={p}
                  label="Desconectar"
                  danger
                  compact
                  onPress={() =>
                    confirmDestructiveAction({
                      title: 'Desconectar Google Drive',
                      message: 'Os dados locais serão mantidos neste aparelho, mas a sincronização será pausada.',
                      confirmLabel: 'Desconectar',
                      onConfirm: () => void sync.disconnect(),
                    })
                  }
                />
              </View>
            )}
          </ModernCard>

          <ModernCard p={p} style={{ gap: 10 }}>
            <View style={styles.cardHeaderIcon}>
              <User size={16} color={p.ink} />
              <Text style={[styles.subTitle, { color: p.ink }]}>Perfil local</Text>
            </View>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="Seu nome"
              placeholderTextColor={p.muted}
              style={[styles.input, { backgroundColor: p.surfaceAlt, borderColor: p.border, color: p.ink }]}
            />
            <ModernButton p={p} label="Salvar nome" primary compact onPress={() => void store.saveDisplayName(name)} />
          </ModernCard>

          <ModernCard p={p} style={{ gap: 10 }}>
            <View style={styles.cardHeaderIcon}>
              <Cpu size={16} color={p.ink} />
              <Text style={[styles.subTitle, { color: p.ink }]}>Provedor de IA</Text>
            </View>
            <TextInput
              value={endpoint}
              onChangeText={setEndpoint}
              placeholder="Endpoint"
              placeholderTextColor={p.muted}
              style={[styles.input, { backgroundColor: p.surfaceAlt, borderColor: p.border, color: p.ink }]}
            />
            <TextInput
              value={model}
              onChangeText={setModel}
              placeholder="Modelo"
              placeholderTextColor={p.muted}
              style={[styles.input, { backgroundColor: p.surfaceAlt, borderColor: p.border, color: p.ink }]}
            />
            <TextInput
              value={apiKey}
              onChangeText={setApiKey}
              placeholder="API Key (sk-...)"
              placeholderTextColor={p.muted}
              style={[styles.input, { backgroundColor: p.surfaceAlt, borderColor: p.border, color: p.ink }]}
            />
            <ModernButton
              p={p}
              label="Salvar IA"
              primary
              compact
              onPress={() => void store.updateAISettings({ endpoint, model })}
            />
          </ModernCard>

          <ModernCard p={p} style={{ gap: 10 }}>
            <View style={styles.cardHeaderIcon}>
              <AlertTriangle size={16} color={p.red} />
              <Text style={[styles.subTitle, { color: p.red }]}>Zona de perigo</Text>
            </View>
            <Text style={{ fontSize: 12, color: p.muted }}>
              Remove permanentemente todos os dados locais deste dispositivo.
            </Text>
            <ModernButton
              p={p}
              label="Resetar todos os dados"
              danger
              compact
              onPress={() =>
                confirmDestructiveAction({
                  title: 'Resetar todos os dados',
                  message: 'Tem certeza? Todas as contas, cartões, lançamentos e metas deste aparelho serão apagados permanentemente.',
                  confirmLabel: 'Resetar',
                  onConfirm: () => void store.factoryReset(),
                })
              }
            />
          </ModernCard>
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
  body: { padding: 14, gap: 12, paddingBottom: 28 },
  backRow: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 2 },
  title: { fontSize: 22, fontWeight: '800', letterSpacing: -0.4 },
  subTitle: { fontSize: 15, fontWeight: '800' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  hubCard: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
  hubIcon: { width: 42, height: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  badgePill: { paddingHorizontal: 9, paddingVertical: 3, borderRadius: 99 },
  grid2: { flexDirection: 'row', gap: 10 },
  grid3: { flexDirection: 'row', gap: 8 },
  lineItem: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingBottom: 10, borderBottomWidth: 1 },
  catBadge: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  miniPillCard: { flex: 1, padding: 10, borderRadius: 10 },
  weekChart: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', height: 112, paddingTop: 6 },
  weekCol: { flex: 1, alignItems: 'center', gap: 6 },
  weekBarSlot: { height: 86, width: '68%', justifyContent: 'flex-end' },
  weekBar: { width: '100%', borderRadius: 6 },
  cardHeaderIcon: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  input: { height: 40, paddingHorizontal: 12, borderRadius: 12, borderWidth: 1, fontSize: 13.5 },
});
