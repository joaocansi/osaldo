import { memo, useRef, useState } from 'react';
import {
  CASH_ACCOUNT_KIND_OPTIONS,
  type AccountKind,
  type CreateAccountInput,
  type FinanceAccount,
} from '../api/types';
import { AdaptiveModal } from '../components/shared/AdaptiveModal';
import { AdaptiveSelect } from '../components/shared/AdaptiveSelect';
import { LedgerButton } from '../components/shared/LedgerButton';
import { LedgerCurrencyInput } from '../components/shared/LedgerCurrencyInput';
import { LedgerTextField } from '../components/shared/LedgerTextField';
import { useModalPresence } from '../hooks/useModalPresence';
import type { PlatformKind } from '../hooks/usePlatform';
import type { ClassicPalette } from '../theme/classicTokens';

const ACCOUNT_KIND_OPTIONS = Object.entries(CASH_ACCOUNT_KIND_OPTIONS).map(([k, label]) => ({
  value: k,
  label,
  accountKind: k as AccountKind,
}));

interface AccountModalProps {
  open: boolean;
  platform: PlatformKind;
  palette: ClassicPalette;
  mode: 'account' | 'card';
  editing?: FinanceAccount | null;
  onClose: () => void;
  onSave: (input: CreateAccountInput) => Promise<void>;
  onDelete?: (accountId: string) => Promise<void>;
}

/** Create / Edit modal for Cash Accounts or Credit Cards. */
export const AccountModal = memo(function AccountModal(props: AccountModalProps) {
  const present = useModalPresence(props.open);
  const sessionRef = useRef(0);
  const prevOpenRef = useRef(false);
  if (props.open && !prevOpenRef.current) {
    sessionRef.current += 1;
  }
  prevOpenRef.current = props.open;

  if (!present) return null;
  return <AccountModalContent key={sessionRef.current} {...props} />;
});

function AccountModalContent({
  open,
  platform,
  palette,
  mode,
  editing,
  onClose,
  onSave,
  onDelete,
}: AccountModalProps) {
  const isMobile = platform === 'mobile';
  const isCard = editing ? editing.kind === 'card' : mode === 'card';

  const [name, setName] = useState(() => editing?.name ?? '');
  const [kind, setKind] = useState<AccountKind>(() => editing?.kind ?? (isCard ? 'card' : 'account'));
  const [openingBalanceCents, setOpeningBalanceCents] = useState(() => editing?.openingBalanceCents ?? 0);
  const [creditLimitCents, setCreditLimitCents] = useState(() => editing?.creditLimitCents ?? 0);
  const [closingDay, setClosingDay] = useState(() => String(editing?.closingDay ?? 25));
  const [dueDay, setDueDay] = useState(() => String(editing?.dueDay ?? 5));
  const [lastFour, setLastFour] = useState(() => editing?.lastFourDigits ?? '');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const kindOptions = ACCOUNT_KIND_OPTIONS;

  const handleSave = async () => {
    if (!name.trim()) {
      setErr('Informe um nome válido.');
      return;
    }
    try {
      await onSave({
        id: editing?.id,
        name: name.trim(),
        kind: isCard ? 'card' : kind,
        openingBalanceCents: isCard ? 0 : openingBalanceCents,
        creditLimitCents: isCard ? creditLimitCents : 0,
        closingDay: Number(closingDay) || 25,
        dueDay: Number(dueDay) || 5,
        lastFourDigits: isCard ? lastFour : null,
      });
      onClose();
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    }
  };

  const body = (
    <>
      <LedgerTextField
        label={isCard ? 'Nome do cartão *' : 'Nome da conta *'}
        placeholder={isCard ? 'Ex.: Itaú Black' : 'Ex.: Itaú'}
        value={name}
        onChange={(e) => setName(e.target.value)}
        palette={palette}
        tall={isMobile}
        autoCapitalize="words"
        enterKeyHint="next"
      />

      {!isCard && (
        <AdaptiveSelect
          platform={platform}
          label="Categoria da conta"
          sheetTitle="Tipo de conta"
          value={kind}
          options={kindOptions}
          onChange={(v) => setKind(v as AccountKind)}
          palette={palette}
        />
      )}

      {isCard ? (
        <>
          <LedgerCurrencyInput
            label="Limite total (R$)"
            valueCents={creditLimitCents}
            onChangeCents={setCreditLimitCents}
            palette={palette}
            large={isMobile}
            enterKeyHint="next"
          />
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 8, width: '100%', minWidth: 0 }}>
            <LedgerTextField
              label="Dia fecha"
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={2}
              value={closingDay}
              onChange={(e) => setClosingDay(e.target.value.replace(/\D/g, '').slice(0, 2))}
              palette={palette}
              tabular
              tall={isMobile}
              enterKeyHint="next"
            />
            <LedgerTextField
              label="Dia vence"
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={2}
              value={dueDay}
              onChange={(e) => setDueDay(e.target.value.replace(/\D/g, '').slice(0, 2))}
              palette={palette}
              tabular
              tall={isMobile}
              enterKeyHint="next"
            />
            <LedgerTextField
              label="Final (4 díg.)"
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={4}
              placeholder="4821"
              value={lastFour}
              onChange={(e) => setLastFour(e.target.value.replace(/\D/g, '').slice(0, 4))}
              palette={palette}
              tabular
              tall={isMobile}
              enterKeyHint="done"
            />
          </div>
        </>
      ) : (
        <LedgerCurrencyInput
          label="Saldo inicial (R$)"
          valueCents={openingBalanceCents}
          onChangeCents={setOpeningBalanceCents}
          palette={palette}
          large={isMobile}
          enterKeyHint="done"
        />
      )}

      {editing && onDelete && (
        <div
          style={{
            marginTop: 6,
            padding: 10,
            borderRadius: 3,
            border: `1px solid ${palette.redBorder}`,
            background: palette.redBg,
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
          }}
        >
          <span style={{ fontSize: 11.5, color: palette.ink }}>
            Excluir remove lançamentos futuros e pendentes do mês atual, mantendo gastos passados já pagos.
          </span>
          {confirmDelete ? (
            <div style={{ display: 'flex', gap: 8 }}>
              <LedgerButton palette={palette} compact onClick={() => setConfirmDelete(false)}>
                Voltar
              </LedgerButton>
              <LedgerButton
                palette={palette}
                variant="danger"
                compact
                onClick={async () => {
                  await onDelete(editing.id);
                  onClose();
                }}
              >
                Confirmar exclusão
              </LedgerButton>
            </div>
          ) : (
            <LedgerButton palette={palette} variant="danger" compact onClick={() => setConfirmDelete(true)}>
              Excluir {isCard ? 'cartão' : 'conta'}
            </LedgerButton>
          )}
        </div>
      )}

      {err && <div style={{ fontSize: 12, fontWeight: 600, color: palette.red }}>{err}</div>}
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
        fullWidth={isMobile}
        style={isMobile ? { minHeight: 42 } : undefined}
      >
        Salvar
      </LedgerButton>
    </>
  );

  const title = editing
    ? isCard
      ? 'Editar cartão'
      : 'Editar conta'
    : isCard
      ? 'Novo cartão'
      : 'Nova conta';

  return (
    <AdaptiveModal
      platform={platform}
      open={open}
      title={title}
      onClose={onClose}
      onSubmit={() => void handleSave()}
      palette={palette}
      width={440}
      footer={footer}
    >
      {body}
    </AdaptiveModal>
  );
}
