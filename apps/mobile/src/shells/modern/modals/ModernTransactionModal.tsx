import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import {
  FINANCE_CATEGORIES,
  accountKindLabel,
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
import { ModernSelectField, type ModernSelectOption } from '../ui/ModernSelectField';

/**
 * Full Modern Mobile Create/Edit Transaction Modal matching Flutter & Desktop Modern:
 * Grouped Account/Card Select, Transfer Origin & Destination Selects, Icon Category Picker,
 * Interactive Calendar Date Picker, and side-by-side Situação + Repetição Selects.
 */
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
  const [accountId, setAccountId] = useState(
    editing?.accountId ??
      initialAccountId ??
      (initialType === 'transfer' ? cash[0]?.id ?? '' : accounts[0]?.id ?? ''),
  );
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

  const switchType = (next: TransactionType) => {
    setType(next);
    setErr(null);
    if (next === 'transfer') {
      const originIsCash = cash.some((a) => a.id === accountId);
      const nextOrigin = originIsCash ? accountId : (cash[0]?.id ?? '');
      setAccountId(nextOrigin);
      const nextTarget = cash.find((a) => a.id !== nextOrigin)?.id ?? '';
      setTargetId(nextTarget);
    } else if (!accountId && accounts[0]) {
      setAccountId(accounts[0].id);
    }
  };

  const accountOptions: ModernSelectOption[] =
    type === 'transfer'
      ? cash.map((a) => ({
          value: a.id,
          label: a.name,
          badge: accountKindLabel(a.kind),
          icon: <ModernAccountKindIcon kind={a.kind} size={14} color={p.ink} />,
        }))
      : [
          ...cash.map((a) => ({
            value: a.id,
            label: a.name,
            group: 'Contas',
            badge: accountKindLabel(a.kind),
            icon: <ModernAccountKindIcon kind={a.kind} size={14} color={p.ink} />,
          })),
          ...cards.map((c) => ({
            value: c.id,
            label: c.name,
            group: 'Cartões de crédito',
            badge: c.lastFourDigits ? `Cartão ••${c.lastFourDigits}` : 'Cartão',
            badgeHighlight: true,
            icon: <ModernAccountKindIcon kind="card" size={14} color={p.blue} />,
          })),
        ];

  const targetOptions: ModernSelectOption[] = cash
    .filter((a) => a.id !== accountId)
    .map((a) => ({
      value: a.id,
      label: a.name,
      badge: accountKindLabel(a.kind),
      icon: <ModernAccountKindIcon kind={a.kind} size={14} color={p.ink} />,
    }));

  const save = async () => {
    if (!name.trim()) return setErr('Informe uma descrição.');
    if (amountCents <= 0) return setErr('Informe um valor maior que zero.');
    if (type === 'transfer') {
      if (cash.length < 2) return setErr('Cadastre pelo menos 2 contas bancárias/carteira para transferir.');
      if (!accountId || !targetId || accountId === targetId) {
        return setErr('Selecione contas de origem e destino diferentes.');
      }
    } else if (!accountId) {
      return setErr('Cadastre e selecione uma conta ou cartão.');
    }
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
                onPress={() => switchType(id)}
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

      <ModernSelectField
        p={p}
        label={type === 'transfer' ? 'Conta de origem' : 'Conta ou Cartão'}
        value={accountId}
        options={accountOptions}
        placeholder={type === 'transfer' ? 'Selecione a conta de origem' : 'Selecione conta ou cartão'}
        emptyMessage={
          type === 'transfer'
            ? 'Nenhuma conta cadastrada. Transferências funcionam entre contas (não cartões).'
            : 'Nenhuma conta ou cartão cadastrado.'
        }
        onChange={(next) => {
          setAccountId(next);
          if (type === 'transfer' && next === targetId) {
            setTargetId(cash.find((a) => a.id !== next)?.id ?? '');
          }
        }}
      />

      {type === 'transfer' ? (
        <ModernSelectField
          p={p}
          label="Conta de destino"
          value={targetId}
          options={targetOptions}
          placeholder="Selecione a conta de destino"
          emptyMessage="Cadastre uma segunda conta para realizar transferências."
          onChange={setTargetId}
        />
      ) : (
        <ModernCategoryPicker p={p} label="Categoria" value={category} onChange={setCategory} />
      )}

      <ModernDateField p={p} label="Data" value={date} onChange={setDate} />

      {/* Side-by-side Situação & Repetição Selects */}
      <View style={styles.row2}>
        <View style={{ flex: 1 }}>
          <ModernSelectField
            p={p}
            label="Situação"
            value={status}
            options={[
              { value: 'paid', label: 'Pago / Recebido' },
              { value: 'pending', label: 'Pendente' },
              { value: 'planned', label: 'Previsto' },
            ]}
            onChange={(v) => setStatus(v as TransactionStatus)}
          />
        </View>
        {!editing ? (
          <View style={{ flex: 1 }}>
            <ModernSelectField
              p={p}
              label="Repetição"
              value={mode}
              options={[
                { value: 'single', label: 'Única' },
                { value: 'recurring', label: 'Fixa mensal' },
                { value: 'installment', label: 'Parcelada' },
              ]}
              onChange={(v) => setMode(v as RecurrenceMode)}
            />
          </View>
        ) : isSeries ? (
          <View style={{ flex: 1 }}>
            <ModernSelectField
              p={p}
              label="Aplicar em"
              value={scope}
              options={[
                { value: 'onlyThis', label: 'Somente esta' },
                { value: 'thisAndFuture', label: 'Esta e próximas' },
              ]}
              onChange={(v) => setScope(v as EditScope)}
            />
          </View>
        ) : null}
      </View>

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
  row2: { flexDirection: 'row', gap: 8, alignItems: 'flex-start' },
  segmented: { flexDirection: 'row', borderRadius: 12, borderWidth: 1, padding: 3, gap: 3 },
  segBtn: { flex: 1, height: 34, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  label: { fontSize: 12, fontWeight: '600' },
  input: { height: 42, paddingHorizontal: 12, borderRadius: 12, borderWidth: 1, fontSize: 13.5 },
  footer: { flexDirection: 'row', justifyContent: 'flex-end', gap: 8, marginTop: 4 },
});
