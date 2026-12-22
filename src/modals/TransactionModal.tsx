import { ArrowUpDown } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  FINANCE_CATEGORIES,
  formatBrl,
  todayIso,
  type CreateTransactionInput,
  type FinanceAccount,
  type FinanceTransaction,
  type RecurrenceMode,
  type TransactionStatus,
  type TransactionType,
  type VoiceEntryDraft,
} from '../api/types';
import { DesktopDateField } from '../components/desktop/DesktopDateField';
import { DesktopModal } from '../components/desktop/DesktopModal';
import { DesktopSelectField, type SelectOption } from '../components/desktop/DesktopSelectField';
import { MobileBottomSheet } from '../components/mobile/MobileBottomSheet';
import { MobileCategorySheet } from '../components/mobile/MobileCategorySheet';
import { MobileDateField } from '../components/mobile/MobileDateField';
import { MobileSelectSheet } from '../components/mobile/MobileSelectSheet';
import { LedgerButton } from '../components/shared/LedgerButton';
import { LedgerCurrencyInput } from '../components/shared/LedgerCurrencyInput';
import { LedgerTextField } from '../components/shared/LedgerTextField';
import type { PlatformKind } from '../hooks/usePlatform';
import type { ClassicPalette } from '../theme/classicTokens';

interface TransactionModalProps {
  open: boolean;
  platform: PlatformKind;
  palette: ClassicPalette;
  accounts: FinanceAccount[];
  initialType?: TransactionType;
  editingTx?: FinanceTransaction | null;
  voiceDraft?: VoiceEntryDraft | null;
  defaultAccountId?: string | null;
  onClose: () => void;
  onSubmitNew: (input: CreateTransactionInput) => Promise<void>;
  onSubmitEdit: (
    target: FinanceTransaction,
    patch: {
      name: string;
      category: string;
      amountCents: number;
      date: string;
      accountId: string;
      targetAccountId?: string | null;
      status: TransactionStatus;
      notes: string;
    },
  ) => Promise<void>;
}

/**
 * Platform-adaptive transaction & transfer modal.
 * Uses Desktop inline dropdowns/calendar on Desktop, and full 48dp Bottom Sheet
 * pickers + 2-column Category Sheet + Hoje/Ontem chips on Mobile.
 */
export function TransactionModal({
  open,
  platform,
  palette,
  accounts,
  initialType = 'expense',
  editingTx,
  voiceDraft,
  defaultAccountId,
  onClose,
  onSubmitNew,
  onSubmitEdit,
}: TransactionModalProps) {
  const isMobile = platform === 'mobile';
  const cashAccounts = useMemo(() => accounts.filter((a) => a.kind !== 'card'), [accounts]);
  const cards = useMemo(() => accounts.filter((a) => a.kind === 'card'), [accounts]);

  const [txType, setTxType] = useState<TransactionType>(initialType);
  const [name, setName] = useState('');
  const [amountCents, setAmountCents] = useState(0);
  const [accountId, setAccountId] = useState('');
  const [targetAccountId, setTargetAccountId] = useState('');
  const [category, setCategory] = useState<string>('Alimentação');
  const [date, setDate] = useState(todayIso());
  const [status, setStatus] = useState<TransactionStatus>('paid');
  const [mode, setMode] = useState<RecurrenceMode>('single');
  const [installmentCount, setInstallmentCount] = useState('2');
  const [notes, setNotes] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setErr(null);
    if (editingTx) {
      setTxType(editingTx.type);
      setName(editingTx.name);
      setAmountCents(editingTx.amountCents);
      setAccountId(editingTx.accountId);
      setTargetAccountId(editingTx.targetAccountId ?? '');
      setCategory(editingTx.category);
      setDate(editingTx.date);
      setStatus(editingTx.status);
      setMode('single');
      setNotes(editingTx.notes);
      return;
    }
    if (voiceDraft) {
      setTxType(voiceDraft.type);
      setName(voiceDraft.name);
      setAmountCents(voiceDraft.amountCents);
      setAccountId(voiceDraft.accountId ?? accounts[0]?.id ?? '');
      setTargetAccountId(voiceDraft.targetAccountId ?? cashAccounts[1]?.id ?? '');
      setCategory(voiceDraft.category);
      setDate(voiceDraft.date);
      setStatus(voiceDraft.status);
      setMode(voiceDraft.mode);
      setInstallmentCount(String(Math.max(2, voiceDraft.installmentCount)));
      setNotes('');
      return;
    }
    setTxType(initialType);
    setName('');
    setAmountCents(0);
    const firstAcc = defaultAccountId ?? (initialType === 'transfer' ? cashAccounts[0]?.id : accounts[0]?.id) ?? '';
    setAccountId(firstAcc);
    setTargetAccountId(cashAccounts.find((a) => a.id !== firstAcc)?.id ?? '');
    setCategory(initialType === 'income' ? 'Salário' : 'Alimentação');
    setDate(todayIso());
    setStatus('paid');
    setMode('single');
    setInstallmentCount('2');
    setNotes('');
  }, [open, editingTx, voiceDraft, initialType, defaultAccountId, accounts, cashAccounts]);

  const methodOptions: SelectOption[] = useMemo(() => {
    const cashOpts: SelectOption[] = cashAccounts.map((a) => ({
      value: a.id,
      label: a.name,
      group: 'CONTAS',
      badge: 'CONTA',
      accountKind: a.kind,
    }));
    const cardOpts: SelectOption[] = cards.map((c) => ({
      value: c.id,
      label: c.lastFourDigits ? `${c.name} ••${c.lastFourDigits}` : c.name,
      group: 'CARTÕES DE CRÉDITO',
      badge: 'CARTÃO',
      subtitle: `Limite ${formatBrl(c.creditLimitCents)}`,
      accountKind: 'card',
    }));
    return txType === 'expense' ? [...cashOpts, ...cardOpts] : cashOpts;
  }, [cashAccounts, cards, txType]);

  const categoryOptions: SelectOption[] = useMemo(
    () => FINANCE_CATEGORIES.map((c) => ({ value: c, label: c, categoryIcon: c })),
    [],
  );

  const statusOptions: SelectOption[] = [
    { value: 'paid', label: txType === 'income' ? 'Recebido' : 'Pago' },
    { value: 'pending', label: 'Pendente' },
    { value: 'planned', label: 'Previsto' },
  ];

  const recurrenceOptions: SelectOption[] = [
    { value: 'single', label: 'Única' },
    { value: 'recurring', label: 'Fixa mensal (contínua)' },
    { value: 'installment', label: 'Parcelada' },
  ];

  const handleSave = async () => {
    setErr(null);
    const finalName = name.trim() || (txType === 'transfer' ? 'Transferência' : '');
    if (!finalName) {
      setErr('Informe a descrição do lançamento.');
      return;
    }
    if (amountCents <= 0) {
      setErr('Informe um valor maior que zero.');
      return;
    }
    if (!accountId) {
      setErr('Selecione uma conta ou cartão.');
      return;
    }
    if (txType === 'transfer' && (!targetAccountId || targetAccountId === accountId)) {
      setErr('Selecione uma conta de destino diferente da origem.');
      return;
    }
    setSaving(true);
    try {
      if (editingTx) {
        await onSubmitEdit(editingTx, {
          name: finalName,
          category: txType === 'transfer' ? 'Outros' : category,
          amountCents,
          date,
          accountId,
          targetAccountId: txType === 'transfer' ? targetAccountId : null,
          status,
          notes,
        });
      } else {
        await onSubmitNew({
          name: finalName,
          category: txType === 'transfer' ? 'Outros' : category,
          amountCents,
          date,
          type: txType,
          accountId,
          targetAccountId: txType === 'transfer' ? targetAccountId : null,
          status,
          notes,
          mode,
          installmentCount: mode === 'installment' ? Math.max(2, Number(installmentCount) || 2) : undefined,
        });
      }
      onClose();
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    } finally {
      setSaving(false);
    }
  };

  const formContent = (
    <>
      {!editingTx && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 6 }}>
          {(['expense', 'income', 'transfer'] as const).map((t) => {
            const active = txType === t;
            const label = t === 'expense' ? 'Despesa (-)' : t === 'income' ? 'Receita (+)' : 'Transferir (⇄)';
            return (
              <LedgerButton
                key={t}
                palette={palette}
                variant={active ? 'primary' : 'secondary'}
                onClick={() => {
                  setTxType(t);
                  if (t === 'income') setCategory('Salário');
                  if (t !== 'expense' && cards.some((c) => c.id === accountId)) {
                    setAccountId(cashAccounts[0]?.id ?? '');
                  }
                }}
              >
                {label}
              </LedgerButton>
            );
          })}
        </div>
      )}

      <LedgerCurrencyInput
        label="Valor (R$) *"
        valueCents={amountCents}
        onChangeCents={setAmountCents}
        palette={palette}
        large={isMobile}
        autoFocus={!isMobile}
      />

      <LedgerTextField
        label="Descrição *"
        placeholder={txType === 'transfer' ? 'Ex.: Reserva mensal' : 'Ex.: Supermercado'}
        value={name}
        onChange={(e) => setName(e.target.value)}
        palette={palette}
        tall={isMobile}
      />

      {txType === 'transfer' ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {isMobile ? (
            <MobileSelectSheet
              label="Conta de origem *"
              sheetTitle="Conta de origem"
              value={accountId}
              options={methodOptions}
              onChange={setAccountId}
              palette={palette}
            />
          ) : (
            <DesktopSelectField
              label="Conta de origem *"
              value={accountId}
              options={methodOptions}
              onChange={setAccountId}
              palette={palette}
            />
          )}
          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <LedgerButton
              palette={palette}
              compact
              onClick={() => {
                const prev = accountId;
                setAccountId(targetAccountId);
                setTargetAccountId(prev);
              }}
            >
              <ArrowUpDown size={13} /> Inverter origem e destino
            </LedgerButton>
          </div>
          {isMobile ? (
            <MobileSelectSheet
              label="Conta de destino *"
              sheetTitle="Conta de destino"
              value={targetAccountId}
              options={methodOptions}
              onChange={setTargetAccountId}
              palette={palette}
            />
          ) : (
            <DesktopSelectField
              label="Conta de destino *"
              value={targetAccountId}
              options={methodOptions}
              onChange={setTargetAccountId}
              palette={palette}
            />
          )}
        </div>
      ) : (
        <>
          {isMobile ? (
            <MobileSelectSheet
              label="Meio de pagamento (Conta ou Cartão) *"
              sheetTitle="Selecionar conta ou cartão"
              value={accountId}
              options={methodOptions}
              onChange={setAccountId}
              palette={palette}
            />
          ) : (
            <DesktopSelectField
              label="Meio de pagamento (Conta ou Cartão) *"
              value={accountId}
              options={methodOptions}
              onChange={setAccountId}
              palette={palette}
            />
          )}

          {isMobile ? (
            <MobileCategorySheet
              label="Categoria *"
              value={category}
              onChange={setCategory}
              palette={palette}
            />
          ) : (
            <DesktopSelectField
              label="Categoria *"
              value={category}
              options={categoryOptions}
              onChange={setCategory}
              palette={palette}
            />
          )}
        </>
      )}

      {isMobile ? (
        <MobileDateField label="Data" value={date} onChange={setDate} palette={palette} />
      ) : (
        <DesktopDateField label="Data" value={date} onChange={setDate} palette={palette} />
      )}

      {/* Situação and Repetição cleanly separated side-by-side */}
      <div style={{ display: 'grid', gridTemplateColumns: editingTx ? '1fr' : '1fr 1fr', gap: 10 }}>
        {isMobile ? (
          <MobileSelectSheet
            label="Situação"
            sheetTitle="Situação do lançamento"
            value={status}
            options={statusOptions}
            onChange={(v) => setStatus(v as TransactionStatus)}
            palette={palette}
          />
        ) : (
          <DesktopSelectField
            label="Situação"
            value={status}
            options={statusOptions}
            onChange={(v) => setStatus(v as TransactionStatus)}
            palette={palette}
          />
        )}

        {!editingTx &&
          (isMobile ? (
            <MobileSelectSheet
              label="Repetição"
              sheetTitle="Repetição"
              value={mode}
              options={recurrenceOptions}
              onChange={(v) => setMode(v as RecurrenceMode)}
              palette={palette}
            />
          ) : (
            <DesktopSelectField
              label="Repetição"
              value={mode}
              options={recurrenceOptions}
              onChange={(v) => setMode(v as RecurrenceMode)}
              palette={palette}
            />
          ))}
      </div>

      {!editingTx && mode === 'installment' && (
        <LedgerTextField
          label="Número de parcelas (2 a 60)"
          type="number"
          min={2}
          max={60}
          value={installmentCount}
          onChange={(e) => setInstallmentCount(e.target.value)}
          palette={palette}
          mono
          tall={isMobile}
        />
      )}

      <LedgerTextField
        label="Observações (opcional)"
        placeholder="Detalhes adicionais"
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        palette={palette}
        tall={isMobile}
      />

      {err && <div style={{ fontSize: 12, fontWeight: 600, color: palette.red }}>{err}</div>}
    </>
  );

  const footer = (
    <>
      <LedgerButton palette={palette} onClick={onClose} fullWidth={isMobile}>
        Cancelar
      </LedgerButton>
      <LedgerButton palette={palette} variant="primary" onClick={handleSave} disabled={saving} fullWidth={isMobile}>
        {saving ? 'Salvando...' : editingTx ? 'Salvar alterações' : 'Salvar lançamento'}
      </LedgerButton>
    </>
  );

  const title = editingTx
    ? 'Editar lançamento'
    : txType === 'transfer'
      ? 'Transferência entre contas'
      : 'Novo lançamento';

  return isMobile ? (
    <MobileBottomSheet open={open} title={title} onClose={onClose} palette={palette} footer={footer} fullHeight>
      {formContent}
    </MobileBottomSheet>
  ) : (
    <DesktopModal open={open} title={title} onClose={onClose} palette={palette} width={520} footer={footer}>
      {formContent}
    </DesktopModal>
  );
}
