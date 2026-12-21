import { formatBRL } from '@saldo/core';
import type { ClassicPalette } from '@saldo/design-tokens';
import { useBudgets, useSaldo } from '@saldo/shared-hooks';
import { ClassicMonthStepper } from '../ui/ClassicMonthStepper';
import { LedgerButton } from '../ui/LedgerButton';

/** `Orçamento` spreadsheet tab in Ledger Classic Desktop. */
export function ClassicBudgetsTab({
  p,
  onNewBudget,
}: {
  p: ClassicPalette;
  onNewBudget: () => void;
}) {
  const { month, setMonth } = useSaldo();
  const { statuses, deleteBudget } = useBudgets();

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      <div style={{ padding: '7px 12px', background: p.toolbar, borderBottom: `1px solid ${p.border}`, display: 'flex', alignItems: 'center', gap: 10 }}>
        <span style={{ fontSize: 12, fontWeight: 700, color: p.ink }}>ORÇAMENTO POR CATEGORIA ({statuses.length} METAS)</span>
        <LedgerButton p={p} label="+ Nova meta" primary onClick={onNewBudget} />
        <div style={{ marginLeft: 'auto' }}><ClassicMonthStepper p={p} month={month} onChange={setMonth} /></div>
      </div>
      <div style={{ flex: 1, overflow: 'auto', background: p.bg }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5, fontVariantNumeric: 'tabular-nums' }}>
          <thead>
            <tr style={{ background: p.head, borderBottom: `1px solid ${p.border}`, fontSize: 10.5, color: p.muted }}>
              <th style={{ padding: '7px 10px', textAlign: 'left' }}>CATEGORIA</th>
              <th style={{ padding: '7px 10px', textAlign: 'right' }}>LIMITE</th>
              <th style={{ padding: '7px 10px', textAlign: 'right' }}>GASTO NO MÊS</th>
              <th style={{ padding: '7px 10px', textAlign: 'right' }}>RESTANTE</th>
              <th style={{ padding: '7px 10px', textAlign: 'right' }}>% USO</th>
              <th style={{ padding: '7px 10px', textAlign: 'right' }}>SITUAÇÃO</th>
              <th style={{ padding: '7px 10px', textAlign: 'right' }}>AÇÕES</th>
            </tr>
          </thead>
          <tbody>
            {statuses.map((s, i) => (
              <tr key={s.budget.id} style={{ background: i % 2 === 1 ? p.rowOdd : p.rowEven, borderBottom: `1px solid ${p.grid}` }}>
                <td style={{ padding: '8px 10px', fontWeight: 700, color: p.ink }}>{s.budget.category}</td>
                <td style={{ padding: '8px 10px', textAlign: 'right', color: p.ink }}>{formatBRL(s.budget.limitCents)}</td>
                <td style={{ padding: '8px 10px', textAlign: 'right', color: p.ink }}>{formatBRL(s.spentCents)}</td>
                <td style={{ padding: '8px 10px', textAlign: 'right', fontWeight: 700, color: s.remainingCents < 0 ? p.red : p.green }}>{formatBRL(s.remainingCents)}</td>
                <td style={{ padding: '8px 10px', textAlign: 'right', fontWeight: 700, color: p.blue }}>{s.usagePercent}%</td>
                <td style={{ padding: '8px 10px', textAlign: 'right', fontWeight: 700, color: s.status === 'exceeded' ? p.red : s.status === 'warning' ? p.amber : p.green }}>
                  {s.status === 'exceeded' ? 'ESTOURADO' : s.status === 'warning' ? 'ATENÇÃO' : 'OK'}
                </td>
                <td style={{ padding: '8px 10px', textAlign: 'right' }}>
                  <LedgerButton p={p} label="Excluir" height={24} onClick={() => void deleteBudget(s.budget.id)} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
