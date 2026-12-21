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
import { ModernCurrencyInput } from '../ui/ModernCurrencyInput';
import { ModernModalSheet } from '../ui/ModernModalSheet';

/** Full Modern Mobile Create/Edit Transaction Modal with live BRL mask & series scope. */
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
        <View style={styles.row3}>
          {([['expense', 'Despesa'], ['income', 'Receita'], ['transfer', 'Transferir']] as const).map(([id, lbl]) => (
            <View key={id} style={{ flex: 1 }}>
              <ModernButton p={p} label={lbl} compact primary={type === id} onPress={() => setType(id)} />
            </View>
          ))}
        </View>
      ) : null}

      <TextInput style={inputStyle} placeholder="Descrição (ex.: Supermercado)" placeholderTextColor={p.muted} value={name} onChangeText={setName} />
      <ModernCurrencyInput p={p} label="Valor" cents={amountCents} onChangeCents={setAmountCents} />

      <Text style={[styles.label, { color: p.muted }]}>{type === 'transfer' ? 'Conta de origem' : 'Conta ou Cartão'}</Text>
      <View style={styles.chipWrap}>
        {cash.map((a) => {
          const act = accountId === a.id;
          return (
            <Pressable
              key={a.id}
              onPress={() => setAccountId(a.id)}
              style={[styles.chip, { backgroundColor: act ? p.primary : p.surfaceAlt, borderColor: act ? p.primary : p.border }]}
            >
              <Text style={{ color: act ? p.onPrimary : p.ink, fontSize: 12, fontWeight: '600' }}>{a.name} · Conta</Text>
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
                  style={[styles.chip, { backgroundColor: act ? p.primary : p.surfaceAlt, borderColor: act ? p.primary : p.border }]}
                >
                  <Text style={{ color: act ? p.onPrimary : p.ink, fontSize: 12, fontWeight: '600' }}>
                    {c.name} · Cartão{c.lastFourDigits ? ` ••${c.lastFourDigits}` : ''}
                  </Text>
                </Pressable>
              );
            })
          : null}
      </View>

      {type === 'transfer' ? (
        <>
          <Text style={[styles.label, { color: p.muted }]}>Conta de destino</Text>
          <View style={styles.chipWrap}>
            {cash.filter((a) => a.id !== accountId).map((a) => {
              const act = targetId === a.id;
              return (
                <Pressable
                  key={a.id}
                  onPress={() => setTargetId(a.id)}
                  style={[styles.chip, { backgroundColor: act ? p.primary : p.surfaceAlt, borderColor: act ? p.primary : p.border }]}
                >
                  <Text style={{ color: act ? p.onPrimary : p.ink, fontSize: 12, fontWeight: '600' }}>{a.name}</Text>
                </Pressable>
              );
            })}
          </View>
        </>
      ) : (
        <>
          <Text style={[styles.label, { color: p.muted }]}>Categoria</Text>
          <View style={styles.chipWrap}>
            {FINANCE_CATEGORIES.map((cat) => {
              const act = category === cat;
              return (
                <Pressable
                  key={cat}
                  onPress={() => setCategory(cat)}
                  style={[styles.chip, { backgroundColor: act ? p.primary : p.surfaceAlt, borderColor: act ? p.primary : p.border }]}
                >
                  <Text style={{ color: act ? p.onPrimary : p.ink, fontSize: 12, fontWeight: '600' }}>{cat}</Text>
                </Pressable>
              );
            })}
          </View>
        </>
      )}

      <TextInput style={inputStyle} placeholder="Data (AAAA-MM-DD)" placeholderTextColor={p.muted} value={date} onChangeText={setDate} />

      <View style={styles.row3}>
        {([['paid', 'Pago'], ['pending', 'Pendente'], ['planned', 'Previsto']] as const).map(([st, lbl]) => (
          <View key={st} style={{ flex: 1 }}>
            <ModernButton p={p} label={lbl} compact primary={status === st} onPress={() => setStatus(st)} />
          </View>
        ))}
      </View>

      {!editing ? (
        <View style={styles.row3}>
          {([['single', 'Única'], ['recurring', 'Fixa mensal'], ['installment', 'Parcelada']] as const).map(([m, lbl]) => (
            <View key={m} style={{ flex: 1 }}>
              <ModernButton p={p} label={lbl} compact primary={mode === m} onPress={() => setMode(m)} />
            </View>
          ))}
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
  row2: { flexDirection: 'row', gap: 8 },
  row3: { flexDirection: 'row', gap: 6 },
  label: { fontSize: 12, fontWeight: '600' },
  input: { height: 42, paddingHorizontal: 12, borderRadius: 12, borderWidth: 1, fontSize: 13.5 },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { paddingHorizontal: 10, paddingVertical: 7, borderRadius: 10, borderWidth: 1 },
  footer: { flexDirection: 'row', justifyContent: 'flex-end', gap: 8, marginTop: 4 },
});
