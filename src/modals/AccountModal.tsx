import { useEffect, useState } from 'react';
import {
  CASH_ACCOUNT_KIND_OPTIONS,
  type AccountKind,
  type CreateAccountInput,
  type FinanceAccount,
} from '../api/types';
import { DesktopModal } from '../components/desktop/DesktopModal';
import { DesktopSelectField } from '../components/desktop/DesktopSelectField';
import { MobileBottomSheet } from '../components/mobile/MobileBottomSheet';
import { MobileSelectSheet } from '../components/mobile/MobileSelectSheet';
import { LedgerButton } from '../components/shared/LedgerButton';
import { LedgerCurrencyInput } from '../components/shared/LedgerCurrencyInput';
import { LedgerTextField } from '../components/shared/LedgerTextField';
import type { PlatformKind } from '../hooks/usePlatform';
import type { ClassicPalette } from '../theme/classicTokens';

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
export function AccountModal({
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

  const [name, setName] = useState('');
  const [kind, setKind] = useState<AccountKind>(isCard ? 'card' : 'account');
  const [openingBalanceCents, setOpeningBalanceCents] = useState(0);
  const [creditLimitCents, setCreditLimitCents] = useState(0);
  const [closingDay, setClosingDay] = useState('25');
  const [dueDay, setDueDay] = useState('5');
  const [lastFour, setLastFour] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setErr(null);
    setConfirmDelete(false);
    if (editing) {
      setName(editing.name);
      setKind(editing.kind);
      setOpeningBalanceCents(editing.openingBalanceCents);
      setCreditLimitCents(editing.creditLimitCents);
      setClosingDay(String(editing.closingDay));
      setDueDay(String(editing.dueDay));
      setLastFour(editing.lastFourDigits ?? '');
    } else {
      setName('');
      setKind(mode === 'card' ? 'card' : 'account');
      setOpeningBalanceCents(0);
      setCreditLimitCents(0);
      setClosingDay('25');
      setDueDay('5');
      setLastFour('');
    }
  }, [open, editing, mode]);

  const kindOptions = Object.entries(CASH_ACCOUNT_KIND_OPTIONS).map(([k, label]) => ({
    value: k,
    label,
    accountKind: k as AccountKind,
  }));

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
      />

      {!isCard &&
        (isMobile ? (
          <MobileSelectSheet
            label="Categoria da conta"
            sheetTitle="Tipo de conta"
            value={kind}
            options={kindOptions}
            onChange={(v) => setKind(v as AccountKind)}
            palette={palette}
          />
        ) : (
          <DesktopSelectField
            label="Categoria da conta"
            value={kind}
            options={kindOptions}
            onChange={(v) => setKind(v as AccountKind)}
            palette={palette}
          />
        ))}

      {isCard ? (
        <>
          <LedgerCurrencyInput
            label="Limite total (R$)"
            valueCents={creditLimitCents}
            onChangeCents={setCreditLimitCents}
            palette={palette}
            large={isMobile}
          />
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8 }}>
            <LedgerTextField
              label="Dia fecha"
              type="number"
              min={1}
              max={28}
              value={closingDay}
              onChange={(e) => setClosingDay(e.target.value)}
              palette={palette}
              mono
            />
            <LedgerTextField
              label="Dia vence"
              type="number"
              min={1}
              max={28}
              value={dueDay}
              onChange={(e) => setDueDay(e.target.value)}
              palette={palette}
              mono
            />
            <LedgerTextField
              label="Final (4 díg.)"
              maxLength={4}
              placeholder="4821"
              value={lastFour}
              onChange={(e) => setLastFour(e.target.value.replace(/\D/g, '').slice(0, 4))}
              palette={palette}
              mono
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
        />
      )}

      {editing && onDelete && (
        <div
          style={{
            marginTop: 6,
            padding: 10,
            borderRadius: 3,
            border: `1px solid ${palette.red}`,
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
      <LedgerButton palette={palette} onClick={onClose} fullWidth={isMobile}>
        Cancelar
      </LedgerButton>
      <LedgerButton palette={palette} variant="primary" onClick={handleSave} fullWidth={isMobile}>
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

  return isMobile ? (
    <MobileBottomSheet open={open} title={title} onClose={onClose} palette={palette} footer={footer}>
      {body}
    </MobileBottomSheet>
  ) : (
    <DesktopModal open={open} title={title} onClose={onClose} palette={palette} width={440} footer={footer}>
      {body}
    </DesktopModal>
  );
}
