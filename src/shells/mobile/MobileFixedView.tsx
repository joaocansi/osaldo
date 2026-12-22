import { Plus } from 'lucide-react';
import { formatBrl, formatDayMonth, type FinanceAccount, type FinanceTransaction } from '../../api/types';
import { LedgerButton } from '../../components/shared/LedgerButton';
import { MethodIcon } from '../../components/shared/MethodIcon';
import { StatusBadge } from '../../components/shared/StatusBadge';
import type { ClassicPalette } from '../../theme/classicTokens';

interface MobileFixedViewProps {
  rows: FinanceTransaction[];
  accounts: FinanceAccount[];
  palette: ClassicPalette;
  onNewFixed: () => void;
  onTogglePaid: (tx: FinanceTransaction) => void;
}

/** Mobile Classic Fixed Monthly & Installments view inside the main shell. */
export function MobileFixedView({ rows, accounts, palette, onNewFixed, onTogglePaid }: MobileFixedViewProps) {
  const accMap = new Map(accounts.map((a) => [a.id, a]));
  const totalOut = rows.filter((r) => r.type === 'expense').reduce((s, r) => s + r.amountCents, 0);

  return (
    <div style={{ flex: 1, overflowY: 'auto', background: palette.bg }}>
      <div style={{ padding: '9px 12px', background: palette.toolbar, borderBottom: `1px solid ${palette.border}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <LedgerButton palette={palette} variant="primary" compact onClick={onNewFixed}>
          <Plus size={13} /> Novo fixo
        </LedgerButton>
        <span className="mono" style={{ fontSize: 12, fontWeight: 700, color: palette.red }}>
          Comprometido: {formatBrl(-totalOut)}
        </span>
      </div>

      {rows.length === 0 ? (
        <div style={{ padding: 28, textAlign: 'center', fontSize: 12.5, color: palette.muted }}>
          Nenhum lançamento fixo ou parcelado neste mês.
        </div>
      ) : (
        rows.map((tx, idx) => {
          const method = accMap.get(tx.accountId);
          return (
            <div
              key={tx.id}
              style={{
                padding: '10px 12px',
                background: idx % 2 === 0 ? palette.rowEven : palette.rowOdd,
                borderBottom: `1px solid ${palette.grid}`,
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <StatusBadge
                  label={tx.status === 'paid' ? 'PAGO' : 'PEND'}
                  tone={tx.status === 'paid' ? 'green' : 'amber'}
                  palette={palette}
                  onClick={() => onTogglePaid(tx)}
                />
                <div>
                  <div style={{ fontSize: 12.5, fontWeight: 700, color: palette.ink }}>{tx.name}</div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 10.5, color: palette.muted, marginTop: 2 }}>
                    <span className="mono">{formatDayMonth(tx.dueDate)}</span>
                    <span>·</span>
                    <span>{tx.installmentCount > 1 ? `${tx.installmentNumber}/${tx.installmentCount}` : 'Mensal (∞)'}</span>
                    <span>·</span>
                    <MethodIcon kind={method?.kind} size={10} color={palette.muted} />
                    <span>{method?.name ?? ''}</span>
                  </div>
                </div>
              </div>
              <span className="mono" style={{ fontSize: 12.5, fontWeight: 700, color: tx.type === 'income' ? palette.green : palette.red }}>
                {formatBrl(tx.type === 'income' ? tx.amountCents : -tx.amountCents, tx.type === 'income')}
              </span>
            </div>
          );
        })
      )}
    </div>
  );
}
