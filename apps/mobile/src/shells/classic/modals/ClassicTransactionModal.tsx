import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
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
import type { ClassicPalette } from '@saldo/design-tokens';
import { ClassicButton } from '../ui/ClassicButton';
import { ClassicCategoryPicker } from '../ui/ClassicCategoryPicker';
import { ClassicChipGroup } from '../ui/ClassicChipGroup';
import { ClassicCurrencyInput } from '../ui/ClassicCurrencyInput';
import { ClassicDateField } from '../ui/ClassicDateField';
import { ClassicAccountKindIcon } from '../ui/ClassicIcons';
import { ClassicModalSheet } from '../ui/ClassicModalSheet';
import { ClassicSelectField, type ClassicSelectOption } from '../ui/ClassicSelectField';
import { ClassicTextField } from '../ui/ClassicTextField';

/**
 * Create/Edit Transaction Modal for Ledger Classic Mobile mirroring Desktop Classic & Flutter:
 * Select fields for Conta/Cartão (with Conta/Cartão grouping), Transfer Origin & Destination,
 * Icon Category Picker, Calendar Date Picker, and compact side-by-side Situação + Repetição.
 */
export function ClassicTransactionModal({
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
  p: ClassicPalette;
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
  const [error, setError] = useState<string | null>(null);

  const isSeries = Boolean(editing && (editing.seriesId || editing.installmentCount > 1));

  const switchType = (next: TransactionType) => {
    setType(next);
    setError(null);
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

  const accountOptions: ClassicSelectOption[] =
    type === 'transfer'
      ? cash.map((a) => ({
          value: a.id,
          label: a.name,
          badge: accountKindLabel(a.kind),
          icon: <ClassicAccountKindIcon kind={a.kind} size={13} color={p.muted} />,
        }))
      : [
          ...cash.map((a) => ({
            value: a.id,
            label: a.name,
            group: 'Contas',
            badge: accountKindLabel(a.kind),
            icon: <ClassicAccountKindIcon kind={a.kind} size={13} color={p.muted} />,
          })),
          ...cards.map((c) => ({
            value: c.id,
            label: c.name,
            group: 'Cartões de crédito',
            badge: c.lastFourDigits ? `Cartão ••${c.lastFourDigits}` : 'Cartão',
            badgeHighlight: true,
            icon: <ClassicAccountKindIcon kind="card" size={13} color={p.blue} />,
          })),
        ];

  const targetOptions: ClassicSelectOption[] = cash
    .filter((a) => a.id !== accountId)
    .map((a) => ({
      value: a.id,
      label: a.name,
      badge: accountKindLabel(a.kind),
      icon: <ClassicAccountKindIcon kind={a.kind} size={13} color={p.muted} />,
    }));

  const handleSave = async () => {
    if (!name.trim()) return setError('Informe a descrição do lançamento.');
    if (amountCents <= 0) return setError('Informe um valor maior que zero.');
    if (type === 'transfer') {
      if (cash.length < 2) return setError('Cadastre pelo menos 2 contas bancárias/carteira para transferir.');
      if (!accountId || !targetId || accountId === targetId) {
        return setError('Selecione contas de origem e destino diferentes.');
      }
    } else if (!accountId) {
      return setError('Cadastre e selecione uma conta ou cartão.');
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
      setError(e instanceof Error ? e.message : 'Erro ao salvar.');
    }
  };

  return (
    <ClassicModalSheet
      p={p}
      visible
      title={editing ? 'Editar Lançamento' : 'Novo Lançamento'}
      onClose={onClose}
      footer={
        <>
          <ClassicButton p={p} label="Cancelar" onPress={onClose} />
          <ClassicButton p={p} label="Salvar" primary onPress={() => void handleSave()} />
        </>
      }
    >
      {!editing ? (
        <ClassicChipGroup
          p={p}
          label="Tipo"
          value={type}
          options={[
            { value: 'expense', label: 'Despesa (-)' },
            { value: 'income', label: 'Receita (+)' },
            { value: 'transfer', label: 'Transferência (⇄)' },
          ]}
          onChange={(v) => switchType(v as TransactionType)}
        />
      ) : null}

      <ClassicTextField p={p} label="Descrição *" value={name} onChangeText={setName} placeholder="Ex.: Supermercado" />
      <ClassicCurrencyInput p={p} label="Valor (R$) *" cents={amountCents} onChangeCents={setAmountCents} />

      <ClassicSelectField
        p={p}
        label={type === 'transfer' ? 'Conta de origem *' : 'Conta / Cartão *'}
        value={accountId}
        options={accountOptions}
        placeholder={type === 'transfer' ? 'Selecione a conta de origem' : 'Selecione conta ou cartão'}
        emptyMessage={
          type === 'transfer'
            ? 'Nenhuma conta cadastrada. Transferências exigem contas (não cartões).'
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
        <ClassicSelectField
          p={p}
          label="Conta de destino *"
          value={targetId}
          options={targetOptions}
          placeholder="Selecione a conta de destino"
          emptyMessage="Cadastre uma segunda conta para realizar transferências."
          onChange={setTargetId}
        />
      ) : (
        <ClassicCategoryPicker p={p} label="Categoria" value={category} onChange={setCategory} />
      )}

      <ClassicDateField p={p} label="Data" value={date} onChange={setDate} />

      {/* Side-by-side Situação & Repetição selects (matching Desktop Classic & Flutter) */}
      <View style={styles.row2}>
        <View style={{ flex: 1 }}>
          <ClassicSelectField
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
            <ClassicSelectField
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
            <ClassicSelectField
              p={p}
              label="Alterar"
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
        <ClassicTextField
          p={p}
          label="Número de parcelas (2 a 60)"
          value={installments}
          onChangeText={setInstallments}
          digitsOnly
          maxLength={2}
        />
      ) : null}

      <ClassicTextField p={p} label="Observações" value={notes} onChangeText={setNotes} placeholder="Opcional" />
      {error ? <Text style={[styles.err, { color: p.red }]}>{error}</Text> : null}
    </ClassicModalSheet>
  );
}

const styles = StyleSheet.create({
  row2: { flexDirection: 'row', gap: 8, alignItems: 'flex-start' },
  err: { fontSize: 12, fontWeight: '600' },
});
