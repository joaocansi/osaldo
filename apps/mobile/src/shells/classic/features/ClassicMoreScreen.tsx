import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import {
  AlertTriangle,
  ArrowLeft,
  BarChart3,
  CalendarClock,
  ChevronRight,
  Cloud,
  Cpu,
  Palette,
  PieChart,
  Plus,
  RefreshCw,
  Settings,
  Terminal,
  Trash2,
  User,
} from 'lucide-react-native';
import {
  formatBRL,
  formatShortMonthLabel,
  type FinanceTransaction,
} from '@saldo/core';
import type { ClassicPalette } from '@saldo/design-tokens';
import {
  useAnalytics,
  useBudgets,
  useCashAccounts,
  useDriveSync,
  useFixedAndInstallments,
  useSaldo,
} from '@saldo/shared-hooks';
import { confirmDestructiveAction } from '../../../adapters/mobile-confirm';
import { ALLOWS_MOBILE_UI_SWITCH } from '../../../uiVariant';
import { ClassicDriveSyncModal } from '../modals/ClassicDriveSyncModal';
import { ClassicButton } from '../ui/ClassicButton';
import { ClassicCategoryIcon } from '../ui/ClassicIcons';
import { ClassicTextField } from '../ui/ClassicTextField';
import { ClassicFixedScreen } from './ClassicFixedScreen';

export type ClassicMoreSection =
  | 'hub'
  | 'fixed'
  | 'budgets'
  | 'analytics'
  | 'consultas'
  | 'settings';

/**
 * Ledger Classic Mobile `Mais` hub & sub-screens (Fixos, Orçamento, Análises,
 * Consultas, and Configurações) with icon menu cards and full Desktop Classic parity.
 */
export function ClassicMoreScreen({
  p,
  initialSection = 'hub',
  onSectionChange,
  onNewFixed,
  onNewBudget,
  onEditTx,
  onDeleteTx,
}: {
  p: ClassicPalette;
  initialSection?: ClassicMoreSection;
  onSectionChange?: (sec: ClassicMoreSection) => void;
  onNewFixed: () => void;
  onNewBudget: () => void;
  onEditTx: (tx: FinanceTransaction) => void;
  onDeleteTx: (tx: FinanceTransaction) => void;
}) {
  const { snapshot, store } = useSaldo();
  const sync = useDriveSync();
  const { items: fixedItems } = useFixedAndInstallments();
  const { statuses, deleteBudget } = useBudgets();
  const { projections, concentration, expenseXRay } = useAnalytics(4);
  const { totals: cash } = useCashAccounts();

  const [section, setSection] = useState<ClassicMoreSection>(initialSection);
  const [query, setQuery] = useState('');
  const [log, setLog] = useState<Array<{ q: string; a: string }>>([]);
  const [name, setName] = useState(snapshot.displayName ?? '');
  const [endpoint, setEndpoint] = useState(snapshot.ai.endpoint);
  const [model, setModel] = useState(snapshot.ai.model);
  const [apiKey, setApiKey] = useState('');
  const [syncModalOpen, setSyncModalOpen] = useState(false);

  useEffect(() => {
    setSection(initialSection);
  }, [initialSection]);

  const navigate = (next: ClassicMoreSection) => {
    setSection(next);
    onSectionChange?.(next);
  };

  const runQuery = (override?: string) => {
    const q = (override ?? query).trim();
    if (!q) return;
    setLog((prev) => [
      {
        q,
        a: `Consulta local: Saldo ${formatBRL(cash.balanceCents)} · Entradas ${formatBRL(cash.totalMonthIncomeCents)} · Saídas ${formatBRL(cash.totalMonthExpenseCents)} · Projetado ${formatBRL(cash.projectedCents)}.`,
      },
      ...prev,
    ]);
    setQuery('');
  };

  const SECTION_TITLES: Record<ClassicMoreSection, string> = {
    hub: 'MENU DO SISTEMA',
    fixed: 'FIXOS & AGENDA',
    budgets: 'ORÇAMENTOS MENSAIS',
    analytics: 'ANÁLISES & RAIO-X',
    consultas: 'CONSULTAS & COMANDOS',
    settings: 'CONFIGURAÇÕES',
  };

  const MENU_ITEMS: Array<{
    id: ClassicMoreSection;
    title: string;
    subtitle: string;
    badge?: string;
    Icon: typeof Settings;
  }> = [
    {
      id: 'fixed',
      title: 'Fixos & Parcelados',
      subtitle: 'Despesas recorrentes e compras parceladas do mês',
      badge: `${fixedItems.length}`,
      Icon: CalendarClock,
    },
    {
      id: 'budgets',
      title: 'Orçamentos',
      subtitle: 'Tetos mensais por categoria e alertas de limite',
      badge: `${statuses.length}`,
      Icon: PieChart,
    },
    {
      id: 'analytics',
      title: 'Análises',
      subtitle: 'Raio-X de gastos, concentração no mês e projeção 4m',
      Icon: BarChart3,
    },
    {
      id: 'consultas',
      title: 'Consultas & Comando',
      subtitle: 'Perguntas diretas sobre seus números locais',
      Icon: Terminal,
    },
    {
      id: 'settings',
      title: 'Configurações',
      subtitle: 'Interface Classic/Moderna, Tema, Google Drive E2EE e IA',
      Icon: Settings,
    },
  ];

  return (
    <View style={{ flex: 1, backgroundColor: p.bg }}>
      <View style={[styles.sectionBar, { backgroundColor: p.toolbar, borderBottomColor: p.border }]}>
        {section !== 'hub' ? (
          <Pressable
            onPress={() => navigate('hub')}
            style={[styles.backBtn, { backgroundColor: p.bg, borderColor: p.border }]}
          >
            <ArrowLeft size={14} color={p.ink} />
            <Text style={{ fontSize: 11.5, fontWeight: '700', color: p.ink }}>Menu</Text>
          </Pressable>
        ) : null}
        <Text style={[styles.sectionBarTitle, { color: p.ink }]}>{SECTION_TITLES[section]}</Text>
      </View>

      {section === 'fixed' ? (
        <ClassicFixedScreen
          p={p}
          onNewTx={onNewFixed}
          onEditTx={onEditTx}
          onDeleteTx={onDeleteTx}
        />
      ) : (
        <ScrollView contentContainerStyle={styles.body}>
          {section === 'hub' ? (
            <View style={{ gap: 8 }}>
              {MENU_ITEMS.map(({ id, title, subtitle, badge, Icon }) => (
                <Pressable
                  key={id}
                  onPress={() => navigate(id)}
                  style={[styles.menuCard, { backgroundColor: p.rowEven, borderColor: p.border }]}
                >
                  <View style={[styles.menuIconBox, { backgroundColor: p.head, borderColor: p.border }]}>
                    <Icon size={17} color={p.accentBg} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 13.5, fontWeight: '800', color: p.ink }}>{title}</Text>
                    <Text style={{ fontSize: 11, color: p.muted, marginTop: 2 }}>{subtitle}</Text>
                  </View>
                  {badge ? (
                    <View style={[styles.countPill, { backgroundColor: p.head, borderColor: p.border }]}>
                      <Text style={{ fontSize: 11, fontWeight: '800', color: p.ink }}>{badge}</Text>
                    </View>
                  ) : null}
                  <ChevronRight size={15} color={p.muted} />
                </Pressable>
              ))}
            </View>
          ) : null}

          {section === 'budgets' ? (
            <>
              <View style={styles.rowBetween}>
                <Text style={[styles.heading, { color: p.ink }]}>METAS ATIVAS ({statuses.length})</Text>
                <ClassicButton
                  p={p}
                  label="Nova meta"
                  icon={<Plus size={13} color={p.accentInk} />}
                  primary
                  compact
                  onPress={onNewBudget}
                />
              </View>
              {statuses.length === 0 ? (
                <Text style={{ color: p.muted, fontSize: 13 }}>Nenhuma meta mensal cadastrada.</Text>
              ) : (
                statuses.map((s) => {
                  const stColor = s.status === 'exceeded' ? p.red : s.status === 'warning' ? p.amber : p.green;
                  return (
                    <View key={s.budget.id} style={[styles.box, { backgroundColor: p.rowEven, borderColor: p.border }]}>
                      <View style={styles.rowBetween}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                          <View style={[styles.smallIcon, { backgroundColor: p.head, borderColor: p.border }]}>
                            <ClassicCategoryIcon category={s.budget.category} size={14} color={p.muted} />
                          </View>
                          <Text style={{ fontWeight: '800', color: p.ink, fontSize: 13.5 }}>{s.budget.category}</Text>
                        </View>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                          <Text style={{ fontWeight: '800', color: stColor, fontSize: 12.5 }}>{s.usagePercent}%</Text>
                          <Pressable onPress={() => void deleteBudget(s.budget.id)} style={{ padding: 4 }}>
                            <Trash2 size={14} color={p.muted} />
                          </Pressable>
                        </View>
                      </View>
                      <View style={[styles.barTrack, { backgroundColor: p.grid }]}>
                        <View style={[styles.barFill, { width: `${Math.min(100, s.usagePercent)}%`, backgroundColor: stColor }]} />
                      </View>
                      <View style={styles.rowBetween}>
                        <Text style={{ fontSize: 11.5, color: p.muted }}>Gasto {formatBRL(s.spentCents)}</Text>
                        <Text style={{ fontSize: 11.5, color: p.muted }}>Limite {formatBRL(s.budget.limitCents)}</Text>
                      </View>
                    </View>
                  );
                })
              )}
            </>
          ) : null}

          {section === 'analytics' ? (
            <>
              <View style={[styles.panel, { borderColor: p.border }]}>
                <View style={[styles.panelHead, { backgroundColor: p.head, borderBottomColor: p.border }]}>
                  <Text style={[styles.heading, { color: p.ink }]}>RAIO-X DE GASTOS (FIXO · PARCELADO · VARIÁVEL)</Text>
                </View>
                <View style={[styles.xrayGrid, { backgroundColor: p.rowEven }]}>
                  <View style={[styles.xrayCell, { borderRightColor: p.grid }]}>
                    <Text style={{ fontSize: 10.5, color: p.muted }}>Fixos</Text>
                    <Text style={{ fontSize: 13.5, fontWeight: '800', color: p.ink, marginTop: 2 }}>{formatBRL(expenseXRay.fixedCents)}</Text>
                  </View>
                  <View style={[styles.xrayCell, { borderRightColor: p.grid }]}>
                    <Text style={{ fontSize: 10.5, color: p.muted }}>Parcelados</Text>
                    <Text style={{ fontSize: 13.5, fontWeight: '800', color: p.blue, marginTop: 2 }}>{formatBRL(expenseXRay.installmentCents)}</Text>
                  </View>
                  <View style={styles.xrayCell}>
                    <Text style={{ fontSize: 10.5, color: p.muted }}>Variáveis</Text>
                    <Text style={{ fontSize: 13.5, fontWeight: '800', color: p.ink, marginTop: 2 }}>{formatBRL(expenseXRay.variableCents)}</Text>
                  </View>
                </View>
              </View>

              <View style={[styles.panel, { borderColor: p.border }]}>
                <View style={[styles.panelHead, { backgroundColor: p.head, borderBottomColor: p.border }]}>
                  <Text style={[styles.heading, { color: p.ink }]}>CONCENTRAÇÃO DE GASTOS NO MÊS</Text>
                </View>
                {concentration.buckets.map((b, idx) => (
                  <View
                    key={b.label}
                    style={[
                      styles.panelRow,
                      { backgroundColor: idx % 2 === 1 ? p.rowOdd : p.rowEven, borderBottomColor: p.grid },
                    ]}
                  >
                    <Text style={{ color: p.ink, fontSize: 12, flex: 1 }}>{b.label}</Text>
                    <Text style={{ color: p.muted, fontSize: 11, marginRight: 10 }}>{b.count} lanç.</Text>
                    <Text style={{ color: p.ink, fontWeight: '700', fontSize: 12, marginRight: 8 }}>{formatBRL(b.totalCents)}</Text>
                    <Text style={{ color: p.blue, fontWeight: '800', fontSize: 12, width: 42, textAlign: 'right' }}>
                      {b.percent.toFixed(1)}%
                    </Text>
                  </View>
                ))}
              </View>

              <View style={[styles.panel, { borderColor: p.border }]}>
                <View style={[styles.panelHead, { backgroundColor: p.head, borderBottomColor: p.border }]}>
                  <Text style={[styles.heading, { color: p.ink }]}>PROJEÇÃO (4 MESES)</Text>
                </View>
                {projections.map((r, idx) => (
                  <View
                    key={r.monthKey}
                    style={[
                      styles.panelRow,
                      { backgroundColor: idx % 2 === 1 ? p.rowOdd : p.rowEven, borderBottomColor: p.grid },
                    ]}
                  >
                    <Text style={{ color: p.ink, fontWeight: '700', fontSize: 12.5, flex: 1 }}>
                      {formatShortMonthLabel(r.monthKey)}
                    </Text>
                    <Text style={{ color: r.endBalanceCents >= 0 ? p.blue : p.red, fontWeight: '800', fontSize: 12.5 }}>
                      {formatBRL(r.endBalanceCents)}
                    </Text>
                  </View>
                ))}
              </View>
            </>
          ) : null}

          {section === 'consultas' ? (
            <>
              <View style={[styles.box, { backgroundColor: p.rowEven, borderColor: p.border, gap: 10 }]}>
                <ClassicTextField
                  p={p}
                  label="Comando ou consulta sobre seus dados"
                  value={query}
                  onChangeText={setQuery}
                  placeholder="Ex.: Quanto gastei este mês?"
                />
                <ClassicButton
                  p={p}
                  label="Executar consulta"
                  icon={<Terminal size={14} color={p.accentInk} />}
                  primary
                  onPress={() => runQuery()}
                />
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                  {['Resumo do mês', 'Saldo projetado', 'Maiores gastos'].map((prompt) => (
                    <ClassicButton key={prompt} p={p} label={prompt} compact onPress={() => runQuery(prompt)} />
                  ))}
                </View>
              </View>
              {log.map((item, i) => (
                <View key={i} style={[styles.box, { backgroundColor: p.rowOdd, borderColor: p.border }]}>
                  <Text style={{ color: p.blue, fontWeight: '800', fontSize: 12 }}>&gt; {item.q}</Text>
                  <Text style={{ color: p.ink, fontSize: 12.5, marginTop: 4 }}>{item.a}</Text>
                </View>
              ))}
            </>
          ) : null}

          {section === 'settings' ? (
            <>
              {/* Aparência & Interface */}
              <View style={[styles.panel, { borderColor: p.border }]}>
                <View style={[styles.panelHead, { backgroundColor: p.head, borderBottomColor: p.border }]}>
                  <Palette size={13} color={p.muted} />
                  <Text style={[styles.heading, { color: p.ink }]}>APARÊNCIA & INTERFACE</Text>
                </View>
                <View style={[styles.panelBody, { backgroundColor: p.rowEven }]}>
                  <View style={styles.rowBetween}>
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: 13, fontWeight: '700', color: p.ink }}>Modo escuro</Text>
                      <Text style={{ fontSize: 11, color: p.muted }}>Alterna entre esquema Claro e Escuro</Text>
                    </View>
                    <Switch
                      value={p.dark}
                      onValueChange={(next) =>
                        void store.updateAppearance({ themeMode: next ? 'dark' : 'light' })
                      }
                      trackColor={{ false: p.border, true: p.accentBg }}
                    />
                  </View>
                  {ALLOWS_MOBILE_UI_SWITCH ? (
                    <View style={[styles.rowBetween, { paddingTop: 8, borderTopWidth: 1, borderTopColor: p.grid }]}>
                      <View style={{ flex: 1 }}>
                        <Text style={{ fontSize: 13, fontWeight: '700', color: p.ink }}>Interface Mobile</Text>
                        <Text style={{ fontSize: 11, color: p.muted }}>Ledger Classic ou Moderna</Text>
                      </View>
                      <View style={{ flexDirection: 'row', gap: 6 }}>
                        <ClassicButton
                          p={p}
                          label="Classic"
                          primary
                          compact
                          onPress={() => void store.updateAppearance({ mobileUiStyle: 'classic' })}
                        />
                        <ClassicButton
                          p={p}
                          label="Moderna"
                          compact
                          onPress={() => void store.updateAppearance({ mobileUiStyle: 'modern' })}
                        />
                      </View>
                    </View>
                  ) : null}
                </View>
              </View>

              {/* Perfil Local */}
              <View style={[styles.panel, { borderColor: p.border }]}>
                <View style={[styles.panelHead, { backgroundColor: p.head, borderBottomColor: p.border }]}>
                  <User size={13} color={p.muted} />
                  <Text style={[styles.heading, { color: p.ink }]}>PERFIL LOCAL</Text>
                </View>
                <View style={[styles.panelBody, { backgroundColor: p.rowEven }]}>
                  <ClassicTextField p={p} label="Nome de exibição" value={name} onChangeText={setName} />
                  <ClassicButton p={p} label="Salvar perfil" primary compact onPress={() => void store.saveDisplayName(name)} />
                </View>
              </View>

              {/* Google Drive E2EE */}
              <View style={[styles.panel, { borderColor: p.border }]}>
                <View style={[styles.panelHead, { backgroundColor: p.head, borderBottomColor: p.border }]}>
                  <Cloud size={13} color={p.muted} />
                  <Text style={[styles.heading, { color: p.ink, flex: 1 }]}>SINCRONIZAÇÃO CRIPTOGRAFADA (GOOGLE DRIVE)</Text>
                  <Text style={{ fontSize: 10.5, fontWeight: '800', color: sync.enabled ? p.green : p.blue }}>
                    {sync.enabled ? 'Conectado' : 'Desconectado'}
                  </Text>
                </View>
                <View style={[styles.panelBody, { backgroundColor: p.rowEven }]}>
                  <Text style={{ color: p.ink, fontSize: 12 }}>
                    {sync.enabled
                      ? `Conta conectada: ${sync.accountEmail ?? 'Google Drive'} (${sync.status})`
                      : 'Seus dados ficam apenas neste dispositivo. Conecte sua conta Google para sincronizar com segurança entre computador e celular.'}
                  </Text>
                  {sync.errorMessage ? <Text style={{ color: p.red, fontSize: 11.5 }}>{sync.errorMessage}</Text> : null}
                  {!sync.enabled ? (
                    <ClassicButton
                      p={p}
                      label="Conectar Drive"
                      icon={<Cloud size={13} color={p.accentInk} />}
                      primary
                      compact
                      onPress={() => setSyncModalOpen(true)}
                    />
                  ) : (
                    <View style={{ flexDirection: 'row', gap: 8 }}>
                      <ClassicButton
                        p={p}
                        label="Sincronizar"
                        icon={<RefreshCw size={13} color={p.accentInk} />}
                        primary
                        compact
                        onPress={() => void sync.syncNow()}
                      />
                      <ClassicButton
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
                </View>
              </View>

              {/* Provedor de IA */}
              <View style={[styles.panel, { borderColor: p.border }]}>
                <View style={[styles.panelHead, { backgroundColor: p.head, borderBottomColor: p.border }]}>
                  <Cpu size={13} color={p.muted} />
                  <Text style={[styles.heading, { color: p.ink }]}>PROVEDOR DE CONSULTAS / IA</Text>
                </View>
                <View style={[styles.panelBody, { backgroundColor: p.rowEven }]}>
                  <ClassicTextField p={p} label="Endpoint" value={endpoint} onChangeText={setEndpoint} />
                  <ClassicTextField p={p} label="Modelo" value={model} onChangeText={setModel} />
                  <ClassicTextField p={p} label="API Key" value={apiKey} onChangeText={setApiKey} placeholder="sk-..." />
                  <ClassicButton
                    p={p}
                    label="Salvar IA"
                    primary
                    compact
                    onPress={() => void store.updateAISettings({ endpoint, model })}
                  />
                </View>
              </View>

              {/* Zona de Perigo */}
              <View style={[styles.panel, { borderColor: p.border }]}>
                <View style={[styles.panelHead, { backgroundColor: p.head, borderBottomColor: p.border }]}>
                  <AlertTriangle size={13} color={p.red} />
                  <Text style={[styles.heading, { color: p.red }]}>ZONA DE PERIGO</Text>
                </View>
                <View style={[styles.panelBody, { backgroundColor: p.rowEven }]}>
                  <Text style={{ fontSize: 12, color: p.muted }}>
                    Remove permanentemente todas as contas, cartões, lançamentos e metas deste dispositivo.
                  </Text>
                  <ClassicButton
                    p={p}
                    label="Resetar app"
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
                </View>
              </View>
            </>
          ) : null}
        </ScrollView>
      )}

      {syncModalOpen ? (
        <ClassicDriveSyncModal
          p={p}
          onClose={() => setSyncModalOpen(false)}
          onConnect={(pass, allow) => sync.connect(pass, allow)}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  sectionBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderBottomWidth: 1,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    height: 28,
    borderRadius: 3,
    borderWidth: 1,
  },
  sectionBarTitle: { fontSize: 11.5, fontWeight: '800', letterSpacing: 0.4 },
  body: { padding: 12, gap: 12 },
  heading: { fontSize: 10.5, fontWeight: '800', letterSpacing: 0.3 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  menuCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderWidth: 1,
    borderRadius: 3,
  },
  menuIconBox: {
    width: 36,
    height: 36,
    borderRadius: 3,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countPill: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 3,
    borderWidth: 1,
  },
  box: { padding: 12, borderWidth: 1, borderRadius: 3, gap: 8 },
  smallIcon: { width: 26, height: 26, borderRadius: 3, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  barTrack: { height: 5, borderRadius: 2, overflow: 'hidden' },
  barFill: { height: 5, borderRadius: 2 },
  panel: { borderWidth: 1, borderRadius: 3, overflow: 'hidden' },
  panelHead: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 8, borderBottomWidth: 1 },
  panelBody: { padding: 12, gap: 10 },
  panelRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, paddingVertical: 9, borderBottomWidth: 1 },
  xrayGrid: { flexDirection: 'row' },
  xrayCell: { flex: 1, padding: 10, borderRightWidth: 1, borderRightColor: 'transparent' },
});
