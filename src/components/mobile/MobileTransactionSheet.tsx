import { Check, Pencil, Trash2 } from 'lucide-react';
import {
  formatBrl,
  formatShortDate,
  type FinanceAccount,
  type FinanceTransaction,
} from '../../api/types';
import type { ClassicPalette } from '../../theme/classicTokens';
import { CategoryIcon } from '../shared/CategoryIcon';
import { LedgerButton } from '../shared/LedgerButton';
import { MethodIcon } from '../shared/MethodIcon';
import { StatusBadge } from '../shared/StatusBadge';
import { AdaptiveModal } from '../shared/AdaptiveModal';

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
  if (!tx) return null;

  const accMap = new Map(accounts.map((a) => [a.id, a]));
  const method = accMap.get(tx.accountId);
  const target = tx.targetAccountId ? accMap.get(tx.targetAccountId) : undefined;
  const isIncome = tx.type === 'income';
  const isTransfer = tx.type === 'transfer';
  const isCardPayment = tx.type === 'cardPayment';

  const amountColor = isIncome ? palette.green : isTransfer ? palette.blue : palette.red;
  const signedAmount = isIncome ? tx.amountCents : isTransfer ? tx.amountCents : -tx.amountCents;

  const rows: Array<{ label: string; value: string; methodKind?: FinanceAccount['kind']; cat?: string }> = [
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
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, width: '100%' }}>
          {onTogglePaid && !isCardPayment && (
            <LedgerButton
              palette={palette}
              variant="primary"
              fullWidth
              style={{ minHeight: 40 }}
              onClick={() => {
                onTogglePaid(tx);
                onClose();
              }}
            >
              <Check size={14} />
              {tx.status === 'paid' ? 'Marcar como Pendente' : isIncome ? 'Marcar como Recebido' : 'Marcar como Pago'}
            </LedgerButton>
          )}
          <div style={{ display: 'grid', gridTemplateColumns: onEdit && !isCardPayment ? '1fr 1fr' : '1fr', gap: 8 }}>
            {onEdit && !isCardPayment && (
              <LedgerButton
                palette={palette}
                fullWidth
                style={{ minHeight: 40 }}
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
                style={{ minHeight: 40 }}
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
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          <StatusBadge
            label={tx.status === 'paid' ? (isIncome ? 'RECEBIDO' : 'PAGO') : tx.status === 'planned' ? 'PREVISTO' : 'PENDENTE'}
            tone={tx.status === 'paid' ? 'green' : 'amber'}
            palette={palette}
          />
          {tx.installmentCount > 1 && (
            <StatusBadge label={`PARCELA ${tx.installmentNumber}/${tx.installmentCount}`} tone="blue" palette={palette} />
          )}
          {(tx.seriesId || tx.recurrence === 'monthly') && (
            <StatusBadge label="FIXO MENSAL (∞)" tone="blue" palette={palette} />
          )}
        </div>

        <div style={{ fontSize: 15, fontWeight: 700, color: palette.ink, lineHeight: 1.35 }}>
          {tx.name}
        </div>

        <div className="tabular" style={{ fontSize: 22, fontWeight: 800, color: amountColor }}>
          {formatBrl(signedAmount, isIncome)}
        </div>
      </div>

      <div
        style={{
          border: `1px solid ${palette.border}`,
          borderRadius: 3,
          overflow: 'hidden',
        }}
      >
        {rows.map((row, idx) => (
          <div
            key={row.label}
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-start',
              gap: 12,
              padding: '9px 11px',
              background: idx % 2 === 0 ? palette.rowEven : palette.rowOdd,
              borderBottom: idx < rows.length - 1 ? `1px solid ${palette.grid}` : 'none',
              fontSize: 12.5,
            }}
          >
            <span style={{ color: palette.muted, flexShrink: 0 }}>{row.label}</span>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                fontWeight: 600,
                color: palette.ink,
                textAlign: 'right',
              }}
            >
              {row.methodKind && <MethodIcon kind={row.methodKind} size={13} color={palette.muted} />}
              {row.cat && <CategoryIcon category={row.cat} size={13} color={palette.muted} />}
              <span>{row.value}</span>
            </span>
          </div>
        ))}
      </div>
    </AdaptiveModal>
  );
}
