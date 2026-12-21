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
import { ClassicChipGroup } from '../ui/ClassicChipGroup';
import { ClassicCurrencyInput } from '../ui/ClassicCurrencyInput';
import { ClassicModalSheet } from '../ui/ClassicModalSheet';
import { ClassicTextField } from '../ui/ClassicTextField';

/** Create/Edit Transaction Modal for Ledger Classic Mobile with live BRL mask & series scope. */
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
  const [accountId, setAccountId] = useState(editing?.accountId ?? initialAccountId ?? accounts[0]?.id ?? '');
  const [targetId, setTargetId] = useState(editing?.targetAccountId ?? cash[1]?.id ?? '');
  const [date, setDate] = useState(editing?.date ?? initialDate ?? toIsoDate(new Date()));
  const [status, setStatus] = useState<TransactionStatus>(editing?.status ?? 'paid');
  const [mode, setMode] = useState<RecurrenceMode>('single');
  const [installments, setInstallments] = useState('2');
  const [notes, setNotes] = useState(editing?.notes ?? '');
  const [scope, setScope] = useState<EditScope>('onlyThis');
  const [error, setError] = useState<string | null>(null);

  const isSeries = Boolean(editing && (editing.seriesId || editing.installmentCount > 1));

  const accountChips =
    type === 'transfer'
      ? cash.map((a) => ({ value: a.id, label: a.name, badge: accountKindLabel(a.kind) }))
      : [
          ...cash.map((a) => ({ value: a.id, label: a.name, badge: 'Conta' })),
          ...cards.map((c) => ({
            value: c.id,
            label: c.name,
            badge: c.lastFourDigits ? `Cartão ••${c.lastFourDigits}` : 'Cartão',
          })),
        ];

  const handleSave = async () => {
    if (!name.trim()) return setError('Informe a descrição do lançamento.');
    if (amountCents <= 0) return setError('Informe um valor maior que zero.');
    if (!accountId) return setError('Cadastre e selecione uma conta ou cartão.');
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
          onChange={(v) => setType(v as TransactionType)}
        />
      ) : null}

      <ClassicTextField p={p} label="Descrição *" value={name} onChangeText={setName} placeholder="Ex.: Supermercado" />
      <ClassicCurrencyInput p={p} label="Valor (R$) *" cents={amountCents} onChangeCents={setAmountCents} />
      <ClassicChipGroup
        p={p}
        label={type === 'transfer' ? 'Conta de origem *' : 'Conta / Cartão *'}
        value={accountId}
        options={accountChips}
        onChange={setAccountId}
      />

      {type === 'transfer' ? (
        <ClassicChipGroup
          p={p}
          label="Conta de destino *"
          value={targetId}
          options={cash
            .filter((a) => a.id !== accountId)
            .map((a) => ({ value: a.id, label: a.name, badge: 'Conta' }))}
          onChange={setTargetId}
        />
      ) : (
        <ClassicChipGroup
          p={p}
          label="Categoria"
          value={category}
          options={FINANCE_CATEGORIES.map((c) => ({ value: c, label: c }))}
          onChange={setCategory}
        />
      )}

      <View style={styles.row}>
        <View style={{ flex: 1 }}>
          <ClassicTextField p={p} label="Data (AAAA-MM-DD)" value={date} onChangeText={setDate} placeholder="2026-12-21" />
        </View>
      </View>

      <ClassicChipGroup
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

      {!editing ? (
        <ClassicChipGroup
          p={p}
          label="Repetição"
          value={mode}
          options={[
            { value: 'single', label: 'Única' },
            { value: 'recurring', label: 'Fixa mensal (contínua)' },
            { value: 'installment', label: 'Parcelada' },
          ]}
          onChange={(v) => setMode(v as RecurrenceMode)}
        />
      ) : isSeries ? (
        <ClassicChipGroup
          p={p}
          label="Aplicar alteração"
          value={scope}
          options={[
            { value: 'onlyThis', label: 'Somente esta' },
            { value: 'thisAndFuture', label: 'Esta e as próximas' },
          ]}
          onChange={(v) => setScope(v as EditScope)}
        />
      ) : null}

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
  row: { flexDirection: 'row', gap: 8 },
  err: { fontSize: 12, fontWeight: '600' },
});
