import { Check, Pencil, Trash2 } from 'lucide-react';
import {
  formatShortDate,
  type FinanceAccount,
  type FinanceTransaction,
} from '../../api/types';
import { usePrivacyMode } from '../../hooks/usePrivacyMode';
import type { ClassicPalette } from '../../theme/classicTokens';
import { AdaptiveModal } from '../shared/AdaptiveModal';
import { CategoryIcon } from '../shared/CategoryIcon';
import { LedgerButton } from '../shared/LedgerButton';
import { MethodIcon } from '../shared/MethodIcon';
import { StatusBadge } from '../shared/StatusBadge';

interface MobileTransactionSheetProps {
  tx: FinanceTransaction | null;
  accounts: FinanceAccount[];
  palette: ClassicPalette;
  onClose: () => void;
  onTogglePaid?: (tx: FinanceTransaction) => void;
  onEdit?: (tx: FinanceTransaction) => void;
  onDelete?: (tx: FinanceTransaction) => void;
}

/**
 * Mobile Classic transaction detail & action Bottom Sheet.
 * Opened by tapping any ledger/account/card/fixed row so long titles, full notes,
 * and large amounts stay legible without crowding rows with tiny edit/delete icons.
 */
export function MobileTransactionSheet({
  tx,
  accounts,
  palette,
  onClose,
  onTogglePaid,
  onEdit,
  onDelete,
}: MobileTransactionSheetProps) {
  const { maskBrl } = usePrivacyMode();
  if (!tx) return null;

  const accMap = new Map(accounts.map((a) => [a.id, a]));
  const method = accMap.get(tx.accountId);
  const target = tx.targetAccountId ? accMap.get(tx.targetAccountId) : undefined;
  const isIncome = tx.type === 'income';
  const isTransfer = tx.type === 'transfer';
  const isCardPayment = tx.type === 'cardPayment';

  const amountClass = isIncome
    ? 'text-saldo-green'
    : isTransfer
      ? 'text-saldo-blue'
      : 'text-saldo-red';
  const signedAmount = isIncome ? tx.amountCents : isTransfer ? tx.amountCents : -tx.amountCents;

  const rows: Array<{
    label: string;
    value: string;
    methodKind?: FinanceAccount['kind'];
    cat?: string;
  }> = [
    { label: 'Data', value: formatShortDate(tx.date) },
    { label: 'Vencimento / Fatura', value: formatShortDate(tx.dueDate) },
    {
      label: isTransfer ? 'Conta de origem' : 'Meio de pagamento',
      value: method?.name ?? 'Removido',
      methodKind: method?.kind,
    },
    ...(target
      ? [
          {
            label: isCardPayment ? 'Cartão pago' : 'Conta de destino',
            value: target.name,
            methodKind: target.kind,
          },
        ]
      : []),
    {
      label: 'Categoria',
      value: isCardPayment ? 'Pagamento de fatura' : isTransfer ? 'Transferência' : tx.category,
      cat: !isCardPayment && !isTransfer ? tx.category : undefined,
    },
    ...(tx.notes.trim() ? [{ label: 'Observações', value: tx.notes.trim() }] : []),
  ];

  return (
    <AdaptiveModal
      platform="mobile"
      open={Boolean(tx)}
      title="Detalhes do lançamento"
      onClose={onClose}
      palette={palette}
      footer={
        <div className="flex w-full flex-col gap-2">
          {onTogglePaid && !isCardPayment && (
            <LedgerButton
              palette={palette}
              variant="primary"
              fullWidth
              className="min-h-10"
              onClick={() => {
                onTogglePaid(tx);
                onClose();
              }}
            >
              <Check size={14} />
              {tx.status === 'paid'
                ? 'Marcar como Pendente'
                : isIncome
                  ? 'Marcar como Recebido'
                  : 'Marcar como Pago'}
            </LedgerButton>
          )}
          <div
            className={`grid gap-2 ${onEdit && !isCardPayment ? 'grid-cols-2' : 'grid-cols-1'}`}
          >
            {onEdit && !isCardPayment && (
              <LedgerButton
                palette={palette}
                fullWidth
                className="min-h-10"
                onClick={() => {
                  const current = tx;
                  onClose();
                  onEdit(current);
                }}
              >
                <Pencil size={14} /> Editar
              </LedgerButton>
            )}
            {onDelete && (
              <LedgerButton
                palette={palette}
                variant="danger"
                fullWidth
                className="min-h-10"
                onClick={() => {
                  const current = tx;
                  onClose();
                  onDelete(current);
                }}
              >
                <Trash2 size={14} /> Excluir
              </LedgerButton>
            )}
          </div>
        </div>
      }
    >
      <div className="flex flex-col gap-1.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <StatusBadge
            label={
              tx.status === 'paid'
                ? isIncome
                  ? 'RECEBIDO'
                  : 'PAGO'
                : tx.status === 'planned'
                  ? 'PREVISTO'
                  : 'PENDENTE'
            }
            tone={tx.status === 'paid' ? 'green' : 'amber'}
            palette={palette}
          />
          {tx.installmentCount > 1 && (
            <StatusBadge
              label={`PARCELA ${tx.installmentNumber}/${tx.installmentCount}`}
              tone="blue"
              palette={palette}
            />
          )}
          {(tx.seriesId || tx.recurrence === 'monthly') && (
            <StatusBadge label="FIXO MENSAL (∞)" tone="blue" palette={palette} />
          )}
        </div>

        <div className="text-[15px] font-bold leading-snug text-saldo-ink">{tx.name}</div>

        <div className={`tabular text-[22px] font-extrabold ${amountClass}`}>
          {maskBrl(signedAmount, isIncome)}
        </div>
      </div>

      <div className="overflow-hidden rounded-[3px] border border-saldo-border">
        {rows.map((row, idx) => (
          <div
            key={row.label}
            className={`flex items-start justify-between gap-3 px-2.5 py-2 text-[12.5px] ${
              idx % 2 === 0 ? 'bg-saldo-row-even' : 'bg-saldo-row-odd'
            } ${idx < rows.length - 1 ? 'border-b border-saldo-grid' : ''}`}
          >
            <span className="shrink-0 text-saldo-muted">{row.label}</span>
            <span className="inline-flex items-center gap-1.5 text-right font-semibold text-saldo-ink">
              {row.methodKind && (
                <MethodIcon kind={row.methodKind} size={13} color={palette.muted} />
              )}
              {row.cat && <CategoryIcon category={row.cat} size={13} color={palette.muted} />}
              <span>{row.value}</span>
            </span>
          </div>
        ))}
      </div>
    </AdaptiveModal>
  );
}
