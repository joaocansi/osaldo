import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import {
  FINANCE_CATEGORIES,
  toIsoDate,
  type EditScope,
  type FinanceAccount,
  type FinanceTransaction,
  type RecurrenceMode,
  type TransactionStatus,
  type TransactionType,
} from '@saldo/core';
import type { ModernPalette } from '@saldo/design-tokens';
import { ModernButton } from '../ui/ModernButton';
import { ModernAccountKindIcon } from '../ui/ModernCategoryIcons';
import { ModernCategoryPicker } from '../ui/ModernCategoryPicker';
import { ModernCurrencyInput } from '../ui/ModernCurrencyInput';
import { ModernDateField } from '../ui/ModernDateField';
import { ModernModalSheet } from '../ui/ModernModalSheet';

/** Full Modern Mobile Create/Edit Transaction Modal with interactive calendar date picker, icon category picker & live BRL mask. */
export function ModernTransactionModal({
  p,
  accounts,
  editing,
  initialType = 'expense',
  initialAccountId,
  initialDate,
  onClose,
  onCreate,
  onUpdate,
}: {
  p: ModernPalette;
  accounts: FinanceAccount[];
  editing?: FinanceTransaction | null;
  initialType?: TransactionType;
  initialAccountId?: string;
  initialDate?: string;
  onClose: () => void;
  onCreate: (d: {
    name: string;
    category: string;
    amountCents: number;
    date: string;
    type: TransactionType;
    accountId: string;
    targetAccountId?: string;
    status: TransactionStatus;
    mode: RecurrenceMode;
    installmentCount: number;
    notes: string;
  }) => Promise<void>;
  onUpdate?: (
    target: FinanceTransaction,
    patch: {
      name: string;
      category: string;
      amountCents: number;
      date: string;
      accountId: string;
      status: TransactionStatus;
      notes: string;
    },
    scope: EditScope,
  ) => Promise<void>;
}) {
  const cash = accounts.filter((a) => a.kind !== 'card');
  const cards = accounts.filter((a) => a.kind === 'card');

  const [type, setType] = useState<TransactionType>(editing?.type ?? initialType);
  const [name, setName] = useState(editing?.name ?? '');
  const [amountCents, setAmountCents] = useState(editing?.amountCents ?? 0);
  const [category, setCategory] = useState<string>(editing?.category ?? FINANCE_CATEGORIES[0]);
  const [accountId, setAccountId] = useState(editing?.accountId ?? initialAccountId ?? accounts[0]?.id ?? '');
  const [targetId, setTargetId] = useState(editing?.targetAccountId ?? cash[1]?.id ?? '');
  const [date, setDate] = useState(editing?.date ?? initialDate ?? toIsoDate(new Date()));
  const [status, setStatus] = useState<TransactionStatus>(editing?.status ?? 'paid');
  const [mode, setMode] = useState<RecurrenceMode>('single');
  const [installments, setInstallments] = useState('2');
  const [notes, setNotes] = useState(editing?.notes ?? '');
  const [scope, setScope] = useState<EditScope>('onlyThis');
  const [err, setErr] = useState<string | null>(null);

  const isSeries = Boolean(editing && (editing.seriesId || editing.installmentCount > 1));
  const inputStyle = [styles.input, { backgroundColor: p.surfaceAlt, borderColor: p.border, color: p.ink }];

  const save = async () => {
    if (!name.trim()) return setErr('Informe uma descrição.');
    if (amountCents <= 0) return setErr('Informe um valor maior que zero.');
    if (!accountId) return setErr('Cadastre e selecione uma conta ou cartão.');
    try {
      if (editing && onUpdate) {
        await onUpdate(
          editing,
          { name: name.trim(), category, amountCents, date, accountId, status, notes },
          scope,
        );
      } else {
        await onCreate({
          name: name.trim(),
          category,
          amountCents,
          date,
          type,
          accountId,
          targetAccountId: type === 'transfer' ? targetId : undefined,
          status,
          mode,
          installmentCount: Math.max(2, Number(installments) || 2),
          notes,
        });
      }
      onClose();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Erro ao salvar.');
    }
  };

  return (
    <ModernModalSheet p={p} visible title={editing ? 'Editar lançamento' : 'Novo lançamento'} onClose={onClose}>
      {!editing ? (
        <View style={[styles.segmented, { backgroundColor: p.surfaceAlt, borderColor: p.border }]}>
          {([['expense', 'Despesa'], ['income', 'Receita'], ['transfer', 'Transferir']] as const).map(([id, lbl]) => {
            const act = type === id;
            return (
              <Pressable
                key={id}
                onPress={() => setType(id)}
                style={[styles.segBtn, act && { backgroundColor: p.primary }]}
              >
                <Text style={{ fontSize: 12.5, fontWeight: '700', color: act ? p.onPrimary : p.muted }}>{lbl}</Text>
              </Pressable>
            );
          })}
        </View>
      ) : null}

      <View style={styles.fieldGroup}>
        <Text style={[styles.label, { color: p.muted }]}>Descrição</Text>
        <TextInput style={inputStyle} placeholder="Ex.: Supermercado" placeholderTextColor={p.muted} value={name} onChangeText={setName} />
      </View>

      <ModernCurrencyInput p={p} label="Valor" cents={amountCents} onChangeCents={setAmountCents} />

      <View style={styles.fieldGroup}>
        <Text style={[styles.label, { color: p.muted }]}>{type === 'transfer' ? 'Conta de origem' : 'Conta ou Cartão'}</Text>
        <View style={styles.chipWrap}>
          {cash.map((a) => {
            const act = accountId === a.id;
            return (
              <Pressable
                key={a.id}
                onPress={() => setAccountId(a.id)}
                style={[styles.accChip, { backgroundColor: act ? p.primary : p.surfaceAlt, borderColor: act ? p.primary : p.border }]}
              >
                <ModernAccountKindIcon kind={a.kind} size={13} color={act ? p.onPrimary : p.muted} />
                <Text style={{ color: act ? p.onPrimary : p.ink, fontSize: 12.5, fontWeight: '700' }}>{a.name}</Text>
                <Text style={{ color: act ? p.onPrimary : p.muted, fontSize: 10.5, opacity: 0.78 }}>Conta</Text>
              </Pressable>
            );
          })}
          {type !== 'transfer'
            ? cards.map((c) => {
                const act = accountId === c.id;
                return (
                  <Pressable
                    key={c.id}
                    onPress={() => setAccountId(c.id)}
                    style={[styles.accChip, { backgroundColor: act ? p.primary : p.surfaceAlt, borderColor: act ? p.primary : p.border }]}
                  >
                    <ModernAccountKindIcon kind="card" size={13} color={act ? p.onPrimary : p.muted} />
                    <Text style={{ color: act ? p.onPrimary : p.ink, fontSize: 12.5, fontWeight: '700' }}>{c.name}</Text>
                    <Text style={{ color: act ? p.onPrimary : p.muted, fontSize: 10.5, opacity: 0.78 }}>
                      Cartão{c.lastFourDigits ? ` ••${c.lastFourDigits}` : ''}
                    </Text>
                  </Pressable>
                );
              })
            : null}
        </View>
      </View>

      {type === 'transfer' ? (
        <View style={styles.fieldGroup}>
          <Text style={[styles.label, { color: p.muted }]}>Conta de destino</Text>
          <View style={styles.chipWrap}>
            {cash.filter((a) => a.id !== accountId).map((a) => {
              const act = targetId === a.id;
              return (
                <Pressable
                  key={a.id}
                  onPress={() => setTargetId(a.id)}
                  style={[styles.accChip, { backgroundColor: act ? p.primary : p.surfaceAlt, borderColor: act ? p.primary : p.border }]}
                >
                  <ModernAccountKindIcon kind={a.kind} size={13} color={act ? p.onPrimary : p.muted} />
                  <Text style={{ color: act ? p.onPrimary : p.ink, fontSize: 12.5, fontWeight: '700' }}>{a.name}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      ) : (
        <ModernCategoryPicker p={p} label="Categoria" value={category} onChange={setCategory} />
      )}

      <ModernDateField p={p} label="Data" value={date} onChange={setDate} />

      <View style={styles.fieldGroup}>
        <Text style={[styles.label, { color: p.muted }]}>Situação</Text>
        <View style={[styles.segmented, { backgroundColor: p.surfaceAlt, borderColor: p.border }]}>
          {([['paid', 'Pago'], ['pending', 'Pendente'], ['planned', 'Previsto']] as const).map(([st, lbl]) => {
            const act = status === st;
            return (
              <Pressable key={st} onPress={() => setStatus(st)} style={[styles.segBtn, act && { backgroundColor: p.primary }]}>
                <Text style={{ fontSize: 12, fontWeight: '700', color: act ? p.onPrimary : p.muted }}>{lbl}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {!editing ? (
        <View style={styles.fieldGroup}>
          <Text style={[styles.label, { color: p.muted }]}>Repetição</Text>
          <View style={[styles.segmented, { backgroundColor: p.surfaceAlt, borderColor: p.border }]}>
            {([['single', 'Única'], ['recurring', 'Fixa mensal'], ['installment', 'Parcelada']] as const).map(([m, lbl]) => {
              const act = mode === m;
              return (
                <Pressable key={m} onPress={() => setMode(m)} style={[styles.segBtn, act && { backgroundColor: p.primary }]}>
                  <Text style={{ fontSize: 12, fontWeight: '700', color: act ? p.onPrimary : p.muted }}>{lbl}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      ) : isSeries ? (
        <View style={styles.row2}>
          <View style={{ flex: 1 }}>
            <ModernButton p={p} label="Somente esta" compact primary={scope === 'onlyThis'} onPress={() => setScope('onlyThis')} />
          </View>
          <View style={{ flex: 1 }}>
            <ModernButton p={p} label="Esta e próximas" compact primary={scope === 'thisAndFuture'} onPress={() => setScope('thisAndFuture')} />
          </View>
        </View>
      ) : null}

      {!editing && mode === 'installment' ? (
        <TextInput
          style={inputStyle}
          keyboardType="number-pad"
          maxLength={2}
          placeholder="Número de parcelas (2 a 60)"
          placeholderTextColor={p.muted}
          value={installments}
          onChangeText={(raw) => setInstallments(raw.replace(/\D/g, ''))}
        />
      ) : null}

      <TextInput style={inputStyle} placeholder="Observações (opcional)" placeholderTextColor={p.muted} value={notes} onChangeText={setNotes} />
      {err ? <Text style={{ color: p.red, fontSize: 12.5, fontWeight: '600' }}>{err}</Text> : null}

      <View style={styles.footer}>
        <ModernButton p={p} label="Cancelar" onPress={onClose} />
        <ModernButton p={p} label="Salvar lançamento" primary onPress={() => void save()} />
      </View>
    </ModernModalSheet>
  );
}

const styles = StyleSheet.create({
  fieldGroup: { gap: 6 },
  row2: { flexDirection: 'row', gap: 8 },
  segmented: { flexDirection: 'row', borderRadius: 12, borderWidth: 1, padding: 3, gap: 3 },
  segBtn: { flex: 1, height: 34, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  label: { fontSize: 12, fontWeight: '600' },
  input: { height: 42, paddingHorizontal: 12, borderRadius: 12, borderWidth: 1, fontSize: 13.5 },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  accChip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 8, borderRadius: 10, borderWidth: 1 },
  footer: { flexDirection: 'row', justifyContent: 'flex-end', gap: 8, marginTop: 4 },
});
