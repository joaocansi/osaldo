import { formatBRL, type FinanceTransaction } from '@saldo/core';
import type { ClassicPalette } from '@saldo/design-tokens';
import {
  useFixedAndInstallments,
  useLedgerRegister,
  useSaldo,
} from '@saldo/shared-hooks';
import { ClassicMonthStepper } from '../ui/ClassicMonthStepper';
import { LedgerButton } from '../ui/LedgerButton';

/** `Fixos & Agenda` spreadsheet tab in Ledger Classic Desktop. */
export function ClassicFixedTab({
  p,
  onNewTx,
  onEditTx,
  onDeleteTx,
}: {
  p: ClassicPalette;
  onNewTx: () => void;
  onEditTx: (tx: FinanceTransaction) => void;
  onDeleteTx: (tx: FinanceTransaction) => void;
}) {
  const { month, setMonth } = useSaldo();
  const fixed = useFixedAndInstallments();
  const { togglePaid } = useLedgerRegister();

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      <div style={{ padding: '7px 12px', background: p.toolbar, borderBottom: `1px solid ${p.border}`, display: 'flex', alignItems: 'center', gap: 6 }}>
        <LedgerButton p={p} label="+ Novo fixo" primary onClick={onNewTx} />
        <LedgerButton p={p} label={`Todos (${fixed.allFixed.length})`} primary={fixed.filterKind === 'all'} onClick={() => fixed.setFilterKind('all')} />
        <LedgerButton p={p} label="Recorrentes" primary={fixed.filterKind === 'recurring'} onClick={() => fixed.setFilterKind('recurring')} />
        <LedgerButton p={p} label="Parcelados" primary={fixed.filterKind === 'installment'} onClick={() => fixed.setFilterKind('installment')} />
        <span style={{ marginLeft: 8, fontSize: 12.5, fontWeight: 700, color: p.ink }}>Comprometido: {formatBRL(fixed.totalCommittedCents)}</span>
        <div style={{ marginLeft: 'auto' }}><ClassicMonthStepper p={p} month={month} onChange={setMonth} /></div>
      </div>
      <div style={{ flex: 1, overflow: 'auto', background: p.bg }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5, fontVariantNumeric: 'tabular-nums' }}>
          <thead>
            <tr style={{ background: p.head, borderBottom: `1px solid ${p.border}`, fontSize: 10.5, color: p.muted }}>
              <th style={{ padding: '7px 10px', textAlign: 'left' }}>VENC.</th>
              <th style={{ padding: '7px 10px', textAlign: 'left' }}>STATUS</th>
              <th style={{ padding: '7px 10px', textAlign: 'left' }}>DESCRIÇÃO</th>
              <th style={{ padding: '7px 10px', textAlign: 'left' }}>TIPO</th>
              <th style={{ padding: '7px 10px', textAlign: 'right' }}>VALOR</th>
              <th style={{ padding: '7px 10px', textAlign: 'right' }}>AÇÕES</th>
            </tr>
          </thead>
          <tbody>
            {fixed.items.map((tx, i) => (
              <tr key={tx.id} style={{ background: i % 2 === 1 ? p.rowOdd : p.rowEven, borderBottom: `1px solid ${p.grid}` }}>
                <td style={{ padding: '8px 10px', color: p.muted }}>Dia {tx.dueDate.slice(8, 10)}</td>
                <td style={{ padding: '8px 10px', fontWeight: 700, color: tx.status === 'paid' ? p.green : p.amber }}>
                  {tx.status === 'paid' ? 'PAGO' : tx.projected ? 'PREV' : 'PEND'}
                </td>
                <td style={{ padding: '8px 10px', fontWeight: 600, color: p.ink }}>{tx.name}</td>
                <td style={{ padding: '8px 10px', color: p.muted }}>{tx.installmentCount > 1 ? `Parcela ${tx.installmentNumber}/${tx.installmentCount}` : 'Recorrente (contínua)'}</td>
                <td style={{ padding: '8px 10px', textAlign: 'right', color: p.red, fontWeight: 700 }}>-{formatBRL(tx.amountCents)}</td>
                <td style={{ padding: '8px 10px', textAlign: 'right', whiteSpace: 'nowrap' }}>
                  <div style={{ display: 'inline-flex', gap: 6 }}>
                    <LedgerButton p={p} label={tx.status === 'paid' ? 'Desmarcar' : 'Pagar'} height={24} onClick={() => void togglePaid(tx)} />
                    <LedgerButton p={p} label="Editar" height={24} onClick={() => onEditTx(tx)} />
                    <LedgerButton p={p} label="Excluir" height={24} danger onClick={() => onDeleteTx(tx)} />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
