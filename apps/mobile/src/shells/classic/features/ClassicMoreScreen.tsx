import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { formatBRL, formatShortMonthLabel } from '@saldo/core';
import type { ClassicPalette } from '@saldo/design-tokens';
import { useAnalytics, useBudgets, useCashAccounts, useDriveSync, useSaldo } from '@saldo/shared-hooks';
import { ALLOWS_MOBILE_UI_SWITCH } from '../../../uiVariant';
import { ClassicDriveSyncModal } from '../modals/ClassicDriveSyncModal';
import { ClassicButton } from '../ui/ClassicButton';
import { ClassicTextField } from '../ui/ClassicTextField';

type MoreSection = 'budgets' | 'analytics' | 'consultas' | 'settings';

/** Ledger Classic Mobile `Mais` hub containing Budgets, Analytics, Consultas, and Settings. */
export function ClassicMoreScreen({
  p,
  onNewBudget,
}: {
  p: ClassicPalette;
  onNewBudget: () => void;
}) {
  const { snapshot, store } = useSaldo();
  const sync = useDriveSync();
  const { statuses, deleteBudget } = useBudgets();
  const { projections, concentration, expenseXRay } = useAnalytics(4);
  const { totals: cash } = useCashAccounts();

  const [section, setSection] = useState<MoreSection>('budgets');
  const [query, setQuery] = useState('');
  const [log, setLog] = useState<Array<{ q: string; a: string }>>([]);
  const [name, setName] = useState(snapshot.displayName ?? '');
  const [syncModalOpen, setSyncModalOpen] = useState(false);

  const runQuery = () => {
    const q = query.trim();
    if (!q) return;
    setLog((prev) => [
      {
        q,
        a: `Consulta local: Saldo ${formatBRL(cash.balanceCents)} · Entradas ${formatBRL(cash.monthIncomeCents)} · Saídas ${formatBRL(cash.monthExpenseCents)}.`,
      },
      ...prev,
    ]);
    setQuery('');
  };

  return (
    <View style={{ flex: 1, backgroundColor: p.bg }}>
      <View style={[styles.subTabs, { backgroundColor: p.toolbar, borderBottomColor: p.border }]}>
        {([
          ['budgets', 'Orçamento'],
          ['analytics', 'Análises'],
          ['consultas', 'Consultas'],
          ['settings', 'Config.'],
        ] as const).map(([id, label]) => (
          <ClassicButton key={id} p={p} label={label} compact primary={section === id} onPress={() => setSection(id)} />
        ))}
      </View>

      <ScrollView contentContainerStyle={styles.body}>
        {section === 'budgets' ? (
          <>
            <View style={styles.rowBetween}>
              <Text style={[styles.heading, { color: p.ink }]}>ORÇAMENTOS ({statuses.length})</Text>
              <ClassicButton p={p} label="+ Meta" primary compact onPress={onNewBudget} />
            </View>
            {statuses.length === 0 ? (
              <Text style={{ color: p.muted, fontSize: 13 }}>Nenhuma meta mensal cadastrada.</Text>
            ) : (
              statuses.map((s) => (
                <View key={s.budget.id} style={[styles.box, { backgroundColor: p.rowOdd, borderColor: p.border }]}>
                  <View style={styles.rowBetween}>
                    <Text style={{ fontWeight: '700', color: p.ink }}>{s.budget.category}</Text>
                    <Text style={{ fontWeight: '800', color: s.status === 'exceeded' ? p.red : s.status === 'warning' ? p.amber : p.green }}>
                      {s.usagePercent}%
                    </Text>
                  </View>
                  <Text style={{ fontSize: 12, color: p.muted }}>
                    Gasto {formatBRL(s.spentCents)} / Limite {formatBRL(s.budget.limitCents)}
                  </Text>
                  <View style={{ alignItems: 'flex-end', marginTop: 4 }}>
                    <ClassicButton p={p} label="Excluir" compact onPress={() => void deleteBudget(s.budget.id)} />
                  </View>
                </View>
              ))
            )}
          </>
        ) : null}

        {section === 'analytics' ? (
          <>
            <View style={[styles.box, { backgroundColor: p.rowOdd, borderColor: p.border }]}>
              <Text style={[styles.heading, { color: p.muted }]}>RAIO-X DE GASTOS</Text>
              <Text style={{ color: p.ink, fontSize: 13 }}>Fixos: {formatBRL(expenseXRay.fixedCents)}</Text>
              <Text style={{ color: p.blue, fontSize: 13 }}>Parcelados: {formatBRL(expenseXRay.installmentCents)}</Text>
              <Text style={{ color: p.ink, fontSize: 13 }}>Variáveis: {formatBRL(expenseXRay.variableCents)}</Text>
            </View>
            <View style={[styles.box, { backgroundColor: p.rowOdd, borderColor: p.border }]}>
              <Text style={[styles.heading, { color: p.muted }]}>CONCENTRAÇÃO NO MÊS</Text>
              {concentration.buckets.map((b) => (
                <View key={b.label} style={styles.rowBetween}>
                  <Text style={{ color: p.ink, fontSize: 12.5 }}>{b.label}</Text>
                  <Text style={{ color: p.blue, fontWeight: '700', fontSize: 12.5 }}>
                    {formatBRL(b.totalCents)} ({b.percent.toFixed(0)}%)
                  </Text>
                </View>
              ))}
            </View>
            <View style={[styles.box, { backgroundColor: p.rowOdd, borderColor: p.border }]}>
              <Text style={[styles.heading, { color: p.muted }]}>PROJEÇÃO (4 MESES)</Text>
              {projections.map((r) => (
                <View key={r.monthKey} style={styles.rowBetween}>
                  <Text style={{ color: p.ink, fontWeight: '700', fontSize: 12.5 }}>{formatShortMonthLabel(r.monthKey)}</Text>
                  <Text style={{ color: r.endBalanceCents >= 0 ? p.blue : p.red, fontWeight: '700', fontSize: 12.5 }}>
                    {formatBRL(r.endBalanceCents)}
                  </Text>
                </View>
              ))}
            </View>
          </>
        ) : null}

        {section === 'consultas' ? (
          <>
            <ClassicTextField p={p} label="Consulta local" value={query} onChangeText={setQuery} placeholder="Pergunte sobre seu saldo..." />
            <ClassicButton p={p} label="Executar consulta" primary onPress={runQuery} />
            {log.map((item, i) => (
              <View key={i} style={[styles.box, { backgroundColor: p.rowOdd, borderColor: p.border }]}>
                <Text style={{ color: p.blue, fontWeight: '700', fontSize: 12.5 }}>&gt; {item.q}</Text>
                <Text style={{ color: p.ink, fontSize: 12.5, marginTop: 4 }}>{item.a}</Text>
              </View>
            ))}
          </>
        ) : null}

        {section === 'settings' ? (
          <>
            <View style={[styles.box, { backgroundColor: p.rowOdd, borderColor: p.border, gap: 10 }]}>
              <Text style={[styles.heading, { color: p.muted }]}>APARÊNCIA & INTERFACE</Text>
              <ClassicButton p={p} label={p.dark ? 'Mudar para Claro' : 'Mudar para Escuro'} onPress={() => void store.updateAppearance({ themeMode: p.dark ? 'light' : 'dark' })} />
              {ALLOWS_MOBILE_UI_SWITCH ? (
                <ClassicButton p={p} label="Alternar para Interface Moderna" primary onPress={() => void store.updateAppearance({ mobileUiStyle: 'modern' })} />
              ) : null}
            </View>
            <View style={[styles.box, { backgroundColor: p.rowOdd, borderColor: p.border, gap: 10 }]}>
              <Text style={[styles.heading, { color: p.muted }]}>GOOGLE DRIVE (E2EE)</Text>
              <Text style={{ color: p.ink, fontSize: 12.5 }}>
                {sync.enabled
                  ? `Conectado: ${sync.accountEmail ?? 'Google Drive'} (${sync.status})`
                  : 'Seus dados ficam apenas neste aparelho. Conecte sua conta Google para sincronizar entre celular e computador.'}
              </Text>
              {sync.errorMessage ? <Text style={{ color: p.red, fontSize: 12 }}>{sync.errorMessage}</Text> : null}
              {!sync.enabled ? (
                <ClassicButton p={p} label="Conectar Drive" primary onPress={() => setSyncModalOpen(true)} />
              ) : (
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  <ClassicButton p={p} label="Sincronizar" primary compact onPress={() => void sync.syncNow()} />
                  <ClassicButton p={p} label="Desconectar" danger compact onPress={() => void sync.disconnect()} />
                </View>
              )}
            </View>
            <View style={[styles.box, { backgroundColor: p.rowOdd, borderColor: p.border, gap: 10 }]}>
              <ClassicTextField p={p} label="Nome de exibição" value={name} onChangeText={setName} />
              <ClassicButton p={p} label="Salvar perfil" primary onPress={() => void store.saveDisplayName(name)} />
            </View>
            <ClassicButton p={p} label="Resetar todos os dados" danger onPress={() => void store.factoryReset()} />
          </>
        ) : null}
      </ScrollView>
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
  subTabs: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, padding: 8, borderBottomWidth: 1 },
  body: { padding: 12, gap: 12 },
  heading: { fontSize: 11, fontWeight: '800' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  box: { padding: 12, borderWidth: 1, borderRadius: 3, gap: 6 },
});
