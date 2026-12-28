import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import { ArrowUpDown, ChevronDown, ChevronUp } from 'lucide-react';
import { memo, useEffect, useMemo, useRef, useState } from 'react';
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
import { MobileCategorySheet } from '../components/mobile/MobileCategorySheet';
import { AdaptiveDateField } from '../components/shared/AdaptiveDateField';
import { AdaptiveModal } from '../components/shared/AdaptiveModal';
import { AdaptiveSelect, type SelectOption } from '../components/shared/AdaptiveSelect';
import { CategoryIcon } from '../components/shared/CategoryIcon';
import { LedgerButton } from '../components/shared/LedgerButton';
import { LedgerCurrencyInput } from '../components/shared/LedgerCurrencyInput';
import { LedgerTextField } from '../components/shared/LedgerTextField';
import { blurActiveElement } from '../hooks/useMobileViewport';
import { useModalPresence } from '../hooks/useModalPresence';
import type { PlatformKind } from '../hooks/usePlatform';
import type { ClassicPalette } from '../theme/classicTokens';
import { triggerHaptic } from '../utils/haptics';

const CATEGORY_OPTIONS: SelectOption[] = FINANCE_CATEGORIES.map((c) => ({
  value: c,
  label: c,
  categoryIcon: c,
}));

const RECURRENCE_OPTIONS_ALL: SelectOption[] = [
  { value: 'single', label: 'Única' },
  { value: 'recurring', label: 'Fixa mensal (contínua)' },
  { value: 'installment', label: 'Parcelada' },
];

const RECURRENCE_OPTIONS_RECURRING: SelectOption[] = [
  { value: 'recurring', label: 'Fixa mensal (contínua)' },
  { value: 'installment', label: 'Parcelada' },
];

const STATUS_OPTIONS_EXPENSE: SelectOption[] = [
  { value: 'paid', label: 'Pago' },
  { value: 'pending', label: 'Pendente' },
  { value: 'planned', label: 'Previsto' },
];

const STATUS_OPTIONS_INCOME: SelectOption[] = [
  { value: 'paid', label: 'Recebido' },
  { value: 'pending', label: 'Pendente' },
  { value: 'planned', label: 'Previsto' },
];

const TOGGLE_GROUP_SX = { width: '100%' } as const;
const TOGGLE_BTN_DESKTOP_SX = { py: '5px', px: '10px', fontSize: 12, fontWeight: 600 } as const;
const TOGGLE_BTN_MOBILE_SX = { py: '8px', px: '6px', minHeight: 40, fontSize: 12.5, fontWeight: 600 } as const;

const QUICK_EXPENSE_CATEGORIES = ['Alimentação', 'Transporte', 'Moradia', 'Saúde', 'Lazer', 'Compras'] as const;
const QUICK_INCOME_CATEGORIES = ['Salário', 'Freelance', 'Investimentos', 'Outros'] as const;

interface TransactionModalProps {
  open: boolean;
  platform: PlatformKind;
  palette: ClassicPalette;
  accounts: FinanceAccount[];
  initialType?: TransactionType;
  /** Default recurrence mode (`single`, `recurring`, or `installment`). */
  initialMode?: RecurrenceMode;
  /** When opened from Fixed & Installments, hides `Única` and `Transferir` so fixed/installment is first. */
  recurringOnly?: boolean;
  /** Optional pre-filled ISO date (`YYYY-MM-DD`), e.g. when adding from a specific Agenda day. */
  initialDate?: string | null;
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

function findDifferentCashAccount(
  cashAccounts: FinanceAccount[],
  excludeId: string,
  preferred?: string | null,
): string {
  if (preferred && preferred !== excludeId && cashAccounts.some((a) => a.id === preferred)) {
    return preferred;
  }
  return cashAccounts.find((a) => a.id !== excludeId)?.id ?? '';
}

function computeInitialForm(props: TransactionModalProps, cashAccounts: FinanceAccount[]) {
  const {
    accounts,
    editingTx,
    voiceDraft,
    initialType = 'expense',
    initialMode = 'single',
    recurringOnly = false,
    initialDate = null,
    defaultAccountId,
  } = props;

  if (editingTx) {
    return {
      txType: editingTx.type,
      name: editingTx.name,
      amountCents: editingTx.amountCents,
      accountId: editingTx.accountId,
      targetAccountId:
        editingTx.type === 'transfer'
          ? findDifferentCashAccount(cashAccounts, editingTx.accountId, editingTx.targetAccountId)
          : (editingTx.targetAccountId ?? ''),
      category: editingTx.category,
      date: editingTx.date,
      status: editingTx.status,
      mode: 'single' as RecurrenceMode,
      installmentCount: '2',
      notes: editingTx.notes,
    };
  }

  if (voiceDraft) {
    const origin =
      voiceDraft.type === 'transfer'
        ? (voiceDraft.accountId && cashAccounts.some((a) => a.id === voiceDraft.accountId)
            ? voiceDraft.accountId
            : (cashAccounts[0]?.id ?? ''))
        : (voiceDraft.accountId ?? accounts[0]?.id ?? '');
    return {
      txType: voiceDraft.type,
      name: voiceDraft.name,
      amountCents: voiceDraft.amountCents,
      accountId: origin,
      targetAccountId:
        voiceDraft.type === 'transfer'
          ? findDifferentCashAccount(cashAccounts, origin, voiceDraft.targetAccountId)
          : '',
      category: voiceDraft.category,
      date: voiceDraft.date,
      status: voiceDraft.status,
      mode: voiceDraft.mode,
      installmentCount: String(Math.max(2, voiceDraft.installmentCount)),
      notes: '',
    };
  }

  const resolvedType: TransactionType =
    recurringOnly && initialType === 'transfer' ? 'expense' : initialType;
  const resolvedMode: RecurrenceMode = recurringOnly
    ? initialMode === 'installment'
      ? 'installment'
      : 'recurring'
    : initialMode;
  const firstAcc =
    resolvedType === 'transfer'
      ? (defaultAccountId && cashAccounts.some((a) => a.id === defaultAccountId)
          ? defaultAccountId
          : (cashAccounts[0]?.id ?? ''))
      : (defaultAccountId ?? accounts[0]?.id ?? '');

  return {
    txType: resolvedType,
    name: '',
    amountCents: 0,
    accountId: firstAcc,
    targetAccountId: findDifferentCashAccount(cashAccounts, firstAcc),
    category: resolvedType === 'income' ? 'Salário' : 'Alimentação',
    date: initialDate ?? todayIso(),
    status: 'paid' as TransactionStatus,
    mode: resolvedMode,
    installmentCount: '2',
    notes: '',
  };
}

/**
 * Platform-adaptive transaction & transfer modal.
 * Initializes all fields synchronously on mount (zero cascading `useEffect` re-renders on open).
 */
export const TransactionModal = memo(function TransactionModal(props: TransactionModalProps) {
  const present = useModalPresence(props.open);
  const sessionRef = useRef(0);
  const prevOpenRef = useRef(false);
  if (props.open && !prevOpenRef.current) {
    sessionRef.current += 1;
  }
  prevOpenRef.current = props.open;

  if (!present) return null;
  return <TransactionModalContent key={sessionRef.current} {...props} />;
});

function TransactionModalContent(props: TransactionModalProps) {
  const {
    open,
    platform,
    palette,
    accounts,
    recurringOnly = false,
    editingTx,
    onClose,
    onSubmitNew,
    onSubmitEdit,
  } = props;
  const isMobile = platform === 'mobile';
  const cashAccounts = useMemo(() => accounts.filter((a) => a.kind !== 'card'), [accounts]);
  const cards = useMemo(() => accounts.filter((a) => a.kind === 'card'), [accounts]);

  const initial = useMemo(() => computeInitialForm(props, cashAccounts), []);

  const [txType, setTxType] = useState<TransactionType>(initial.txType);
  const [name, setName] = useState(initial.name);
  const [amountCents, setAmountCents] = useState(initial.amountCents);
  const [accountId, setAccountId] = useState(initial.accountId);
  const [targetAccountId, setTargetAccountId] = useState(initial.targetAccountId);
  const [category, setCategory] = useState<string>(initial.category);
  const [date, setDate] = useState(initial.date);
  const [status, setStatus] = useState<TransactionStatus>(initial.status);
  const [mode, setMode] = useState<RecurrenceMode>(initial.mode);
  const [installmentCount, setInstallmentCount] = useState(initial.installmentCount);
  const [notes, setNotes] = useState(initial.notes);
  const [err, setErr] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [moreOpen, setMoreOpen] = useState(
    () =>
      !isMobile ||
      recurringOnly ||
      initial.mode !== 'single' ||
      initial.status !== 'paid' ||
      Boolean(initial.notes.trim()),
  );
  const errRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (err && isMobile) {
      errRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [err, isMobile]);

  const pickDifferentCashAccount = (excludeId: string, preferred?: string | null): string =>
    findDifferentCashAccount(cashAccounts, excludeId, preferred);

  const cashOptions: SelectOption[] = useMemo(
    () =>
      cashAccounts.map((a) => ({
        value: a.id,
        label: a.name,
        group: 'CONTAS',
        badge: 'CONTA',
        accountKind: a.kind,
      })),
    [cashAccounts],
  );

  const methodOptions: SelectOption[] = useMemo(() => {
    const cardOpts: SelectOption[] = cards.map((c) => ({
      value: c.id,
      label: c.lastFourDigits ? `${c.name} ••${c.lastFourDigits}` : c.name,
      group: 'CARTÕES DE CRÉDITO',
      badge: 'CARTÃO',
      subtitle: `Limite ${formatBrl(c.creditLimitCents)}`,
      accountKind: 'card',
    }));
    return txType === 'expense' ? [...cashOptions, ...cardOpts] : cashOptions;
  }, [cashOptions, cards, txType]);

  // Destination list strictly excludes the currently selected origin account.
  const transferDestinationOptions: SelectOption[] = useMemo(
    () => cashOptions.filter((o) => o.value !== accountId),
    [cashOptions, accountId],
  );

  const statusOptions = txType === 'income' ? STATUS_OPTIONS_INCOME : STATUS_OPTIONS_EXPENSE;
  const recurrenceOptions = recurringOnly ? RECURRENCE_OPTIONS_RECURRING : RECURRENCE_OPTIONS_ALL;

  const handleSelectTxType = (nextType: TransactionType) => {
    setErr(null);
    setTxType(nextType);
    if (nextType === 'income') setCategory('Salário');

    if (nextType === 'transfer') {
      const nextOrigin = cashAccounts.some((a) => a.id === accountId)
        ? accountId
        : (cashAccounts[0]?.id ?? '');
      const nextTarget = pickDifferentCashAccount(nextOrigin, targetAccountId);
      setAccountId(nextOrigin);
      setTargetAccountId(nextTarget);
      return;
    }

    if (nextType !== 'expense' && cards.some((c) => c.id === accountId)) {
      setAccountId(cashAccounts[0]?.id ?? '');
    }
  };

  const handleChangeTransferOrigin = (nextOrigin: string) => {
    setErr(null);
    if (nextOrigin === targetAccountId) {
      // Smoothly swap when user picks the current destination as the new origin.
      const swapped = pickDifferentCashAccount(nextOrigin, accountId);
      setTargetAccountId(swapped);
    } else if (!targetAccountId) {
      setTargetAccountId(pickDifferentCashAccount(nextOrigin));
    }
    setAccountId(nextOrigin);
  };

  const handleChangeTransferDestination = (nextTarget: string) => {
    setErr(null);
    if (nextTarget === accountId) return;
    setTargetAccountId(nextTarget);
  };

  const transferNeedsTwoAccounts = txType === 'transfer' && cashAccounts.length < 2;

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
    if (txType === 'transfer') {
      if (cashAccounts.length < 2) {
        setErr('Cadastre pelo menos duas contas para realizar transferências.');
        return;
      }
      if (!targetAccountId || targetAccountId === accountId) {
        setErr('A conta de origem e a conta de destino não podem ser iguais.');
        return;
      }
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

  const availableTypes: TransactionType[] = recurringOnly
    ? ['expense', 'income']
    : ['expense', 'income', 'transfer'];

  const quickCategories =
    txType === 'income' ? QUICK_INCOME_CATEGORIES : QUICK_EXPENSE_CATEGORIES;
  const statusLabel = statusOptions.find((o) => o.value === status)?.label ?? 'Pago';
  const recurrenceLabel =
    mode === 'recurring' ? 'Fixa mensal' : mode === 'installment' ? `${installmentCount}x` : 'Única';
  const showAdvancedBlock = !isMobile || moreOpen;

  const formContent = (
    <>
      {!editingTx && (
        <ToggleButtonGroup
          exclusive
          fullWidth
          size="small"
          value={txType}
          onChange={(_e, next: TransactionType | null) => {
            if (next) {
              triggerHaptic('selection');
              handleSelectTxType(next);
            }
          }}
          sx={TOGGLE_GROUP_SX}
        >
          {availableTypes.map((t) => {
            const label =
              t === 'expense'
                ? 'Despesa (-)'
                : t === 'income'
                  ? 'Receita (+)'
                  : isMobile
                    ? 'Transferir'
                    : 'Transferir (⇄)';
            return (
              <ToggleButton
                key={t}
                value={t}
                sx={isMobile ? TOGGLE_BTN_MOBILE_SX : TOGGLE_BTN_DESKTOP_SX}
              >
                {label}
              </ToggleButton>
            );
          })}
        </ToggleButtonGroup>
      )}

      <LedgerCurrencyInput
        label="Valor (R$) *"
        valueCents={amountCents}
        onChangeCents={setAmountCents}
        palette={palette}
        large={isMobile}
        autoFocus={!isMobile}
        enterKeyHint="next"
      />

      <LedgerTextField
        label="Descrição *"
        placeholder={txType === 'transfer' ? 'Ex.: Reserva mensal' : 'Ex.: Supermercado'}
        value={name}
        onChange={(e) => setName(e.target.value)}
        palette={palette}
        tall={isMobile}
        autoCapitalize="sentences"
        enterKeyHint={showAdvancedBlock ? 'next' : 'done'}
      />

      {txType === 'transfer' ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {transferNeedsTwoAccounts && (
            <div
              style={{
                padding: '8px 10px',
                borderRadius: 3,
                background: palette.amberBg,
                border: `1px solid ${palette.amberBorder}`,
                color: palette.amber,
                fontSize: 12,
                fontWeight: 600,
              }}
            >
              Cadastre pelo menos duas contas bancárias para transferir entre contas diferentes.
            </div>
          )}

          <AdaptiveSelect
            platform={platform}
            label="Conta de origem *"
            sheetTitle="Conta de origem"
            value={accountId}
            options={cashOptions}
            onChange={handleChangeTransferOrigin}
            palette={palette}
          />

          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <LedgerButton
              palette={palette}
              compact={!isMobile}
              disabled={transferNeedsTwoAccounts || !accountId || !targetAccountId}
              onClick={() => {
                if (!accountId || !targetAccountId || accountId === targetAccountId) return;
                triggerHaptic('selection');
                const prev = accountId;
                setAccountId(targetAccountId);
                setTargetAccountId(prev);
              }}
            >
              <ArrowUpDown size={13} /> Inverter origem e destino
            </LedgerButton>
          </div>

          <AdaptiveSelect
            platform={platform}
            label="Conta de destino *"
            sheetTitle="Conta de destino"
            value={targetAccountId}
            options={transferDestinationOptions}
            onChange={handleChangeTransferDestination}
            palette={palette}
            placeholder={
              transferNeedsTwoAccounts ? 'Cadastre outra conta primeiro' : 'Selecionar destino...'
            }
            disabled={transferNeedsTwoAccounts}
          />
        </div>
      ) : (
        <>
          <AdaptiveSelect
            platform={platform}
            label="Meio de pagamento (Conta ou Cartão) *"
            sheetTitle="Selecionar conta ou cartão"
            value={accountId}
            options={methodOptions}
            onChange={setAccountId}
            palette={palette}
          />

          {isMobile ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <MobileCategorySheet
                label="Categoria *"
                value={category}
                onChange={setCategory}
                palette={palette}
              />
              <div
                style={{
                  display: 'flex',
                  gap: 6,
                  overflowX: 'auto',
                  paddingBottom: 2,
                  WebkitOverflowScrolling: 'touch',
                }}
              >
                {quickCategories.map((cat) => {
                  const active = cat === category;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => {
                        blurActiveElement();
                        triggerHaptic('selection');
                        setCategory(cat);
                      }}
                      style={{
                        height: 32,
                        padding: '0 9px',
                        borderRadius: 3,
                        border: `1px solid ${active ? palette.accentBg : palette.border}`,
                        background: active ? palette.accentBg : palette.toolbar,
                        color: active ? palette.accentInk : palette.ink,
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 5,
                        fontSize: 11.5,
                        fontWeight: 600,
                        whiteSpace: 'nowrap',
                        flexShrink: 0,
                        cursor: 'pointer',
                      }}
                    >
                      <CategoryIcon
                        category={cat}
                        size={12}
                        color={active ? palette.accentInk : palette.muted}
                      />
                      {cat}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <AdaptiveSelect
              platform="desktop"
              label="Categoria *"
              value={category}
              options={CATEGORY_OPTIONS}
              onChange={setCategory}
              palette={palette}
            />
          )}
        </>
      )}

      <AdaptiveDateField platform={platform} label="Data" value={date} onChange={setDate} palette={palette} />

      {isMobile && (
        <button
          type="button"
          onClick={() => {
            blurActiveElement();
            triggerHaptic('selection');
            setMoreOpen((v) => !v);
          }}
          style={{
            width: '100%',
            minHeight: 40,
            padding: '0 10px',
            borderRadius: 3,
            border: `1px solid ${palette.border}`,
            background: palette.toolbar,
            color: palette.ink,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 8,
            fontSize: 12,
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          <span>
            Mais opções{' '}
            <span style={{ color: palette.muted, fontWeight: 500 }}>
              · {statusLabel}
              {!editingTx ? ` · ${recurrenceLabel}` : ''}
              {notes.trim() ? ' · Com obs.' : ''}
            </span>
          </span>
          {moreOpen ? <ChevronUp size={15} color={palette.muted} /> : <ChevronDown size={15} color={palette.muted} />}
        </button>
      )}

      {showAdvancedBlock && (
        <>
          {/* Situação and Repetição cleanly separated side-by-side */}
          <div style={{ display: 'grid', gridTemplateColumns: editingTx ? 'minmax(0, 1fr)' : 'minmax(0, 1fr) minmax(0, 1fr)', gap: 8, width: '100%', minWidth: 0 }}>
            <AdaptiveSelect
              platform={platform}
              label="Situação"
              sheetTitle="Situação do lançamento"
              value={status}
              options={statusOptions}
              onChange={(v) => setStatus(v as TransactionStatus)}
              palette={palette}
            />

            {!editingTx && (
              <AdaptiveSelect
                platform={platform}
                label="Repetição"
                sheetTitle="Repetição"
                value={mode}
                options={recurrenceOptions}
                onChange={(v) => setMode(v as RecurrenceMode)}
                palette={palette}
              />
            )}
          </div>

          {!editingTx && mode === 'installment' && (
            <LedgerTextField
              label="Número de parcelas (2 a 60)"
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={2}
              value={installmentCount}
              onChange={(e) => setInstallmentCount(e.target.value.replace(/\D/g, '').slice(0, 2))}
              palette={palette}
              tabular
              tall={isMobile}
              enterKeyHint="next"
            />
          )}

          <LedgerTextField
            label="Observações (opcional)"
            placeholder="Detalhes adicionais"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            palette={palette}
            tall={isMobile}
            autoCapitalize="sentences"
            enterKeyHint="done"
          />
        </>
      )}

      {err && (
        <div ref={errRef} style={{ fontSize: 12, fontWeight: 600, color: palette.red }}>
          {err}
        </div>
      )}
    </>
  );

  const footer = (
    <>
      <LedgerButton
        palette={palette}
        onClick={onClose}
        fullWidth={isMobile}
        style={isMobile ? { minHeight: 42 } : undefined}
      >
        Cancelar
      </LedgerButton>
      <LedgerButton
        type="submit"
        palette={palette}
        variant="primary"
        disabled={saving || transferNeedsTwoAccounts}
        fullWidth={isMobile}
        style={isMobile ? { minHeight: 42 } : undefined}
      >
        {saving ? 'Salvando...' : editingTx ? 'Salvar alterações' : 'Salvar lançamento'}
      </LedgerButton>
    </>
  );

  const title = editingTx
    ? 'Editar lançamento'
    : txType === 'transfer'
      ? 'Transferência entre contas'
      : recurringOnly
        ? 'Novo fixo / parcelado'
        : 'Novo lançamento';

  return (
    <AdaptiveModal
      open={open}
      platform={platform}
      title={title}
      onClose={onClose}
      onSubmit={() => void handleSave()}
      palette={palette}
      width={520}
      fullHeight
      footer={footer}
    >
      {formContent}
    </AdaptiveModal>
  );
}
