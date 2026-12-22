import { Plus } from 'lucide-react';
import { useState } from 'react';
import {
  formatBrl,
  formatDayMonth,
  type FinanceAccount,
  type FinanceTransaction,
} from '../../api/types';
import { LedgerButton } from '../../components/shared/LedgerButton';
import { MethodIcon } from '../../components/shared/MethodIcon';
import { MonthStepper } from '../../components/shared/MonthStepper';
import { StatusBadge } from '../../components/shared/StatusBadge';
import type { ClassicPalette } from '../../theme/classicTokens';

interface FixedTabProps {
  rows: FinanceTransaction[];
  accounts: FinanceAccount[];
  monthKey: string;
  palette: ClassicPalette;
  onChangeMonth: (mk: string) => void;
  onNewFixed: () => void;
  onTogglePaid: (tx: FinanceTransaction) => void;
}

/** Desktop Classic Fixed Recurring & Installments tab + Due-Date Calendar. */
export function FixedTab({
  rows,
  accounts,
  monthKey,
  palette,
  onChangeMonth,
  onNewFixed,
  onTogglePaid,
}: FixedTabProps) {
  const [filter, setFilter] = useState<'all' | 'recurring' | 'installment'>('all');
  const accMap = new Map(accounts.map((a) => [a.id, a]));

  const filtered = rows.filter((r) => {
    if (filter === 'recurring') return Boolean(r.seriesId || r.recurrence === 'monthly');
    if (filter === 'installment') return r.installmentCount > 1;
    return true;
  });

  const fixedExpense = rows
    .filter((r) => r.type === 'expense' && (r.seriesId || r.recurrence === 'monthly'))
    .reduce((s, r) => s + r.amountCents, 0);
  const installmentExpense = rows
    .filter((r) => r.type === 'expense' && r.installmentCount > 1)
    .reduce((s, r) => s + r.amountCents, 0);

  const [y, m] = monthKey.split('-').map(Number);
  const firstDay = new Date(y, m - 1, 1).getDay();
  const totalDays = new Date(y, m, 0).getDate();
  const dueDays = new Set(rows.map((r) => Number(r.dueDate.split('-')[2])));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0, background: palette.bg }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '8px 14px',
          background: palette.toolbar,
          borderBottom: `1px solid ${palette.border}`,
        }}
      >
        <div style={{ display: 'inline-flex', gap: 6 }}>
          <LedgerButton palette={palette} variant="primary" compact onClick={onNewFixed}>
            <Plus size={13} /> Novo fixo / parcelado
          </LedgerButton>
          {(['all', 'recurring', 'installment'] as const).map((f) => (
            <LedgerButton key={f} palette={palette} variant={filter === f ? 'primary' : 'secondary'} compact onClick={() => setFilter(f)}>
              {f === 'all' ? `Todos (${rows.length})` : f === 'recurring' ? 'Fixos mensais (∞)' : 'Parcelados'}
            </LedgerButton>
          ))}
        </div>
        <MonthStepper monthKey={monthKey} onChangeMonth={onChangeMonth} palette={palette} />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', borderBottom: `1px solid ${palette.border}` }}>
        {[
          { l: 'FIXOS MENSAIS (SAÍDAS)', v: formatBrl(-fixedExpense), c: palette.red },
          { l: 'PARCELADOS NO MÊS', v: formatBrl(-installmentExpense), c: palette.amber },
          { l: 'TOTAL COMPROMETIDO', v: formatBrl(-(fixedExpense + installmentExpense)), c: palette.ink },
        ].map((k, i) => (
          <div key={k.l} style={{ padding: '10px 14px', borderRight: i < 2 ? `1px solid ${palette.grid}` : 'none' }}>
            <div style={{ fontSize: 9.5, fontWeight: 700, color: palette.muted }}>{k.l}</div>
            <div className="mono" style={{ fontSize: 16, fontWeight: 700, color: k.c }}>{k.v}</div>
          </div>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', flex: 1, minHeight: 0 }}>
        <div style={{ overflowY: 'auto', borderRight: `1px solid ${palette.border}` }}>
          {filtered.length === 0 ? (
            <div style={{ padding: 28, textAlign: 'center', color: palette.muted }}>Nenhum lançamento fixo ou parcelado neste mês.</div>
          ) : (
            filtered.map((tx, idx) => {
              const method = accMap.get(tx.accountId);
              return (
                <div
                  key={tx.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '10px 14px',
                    background: idx % 2 === 0 ? palette.rowEven : palette.rowOdd,
                    borderBottom: `1px solid ${palette.grid}`,
                    fontSize: 12.5,
                  }}
                >
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
                    <span className="mono" style={{ fontSize: 11.5, color: palette.muted }}>
                      {formatDayMonth(tx.dueDate)}
                    </span>
                    <StatusBadge
                      label={tx.status === 'paid' ? 'PAGO' : 'PEND'}
                      tone={tx.status === 'paid' ? 'green' : 'amber'}
                      palette={palette}
                      onClick={() => onTogglePaid(tx)}
                    />
                    <strong style={{ color: palette.ink }}>{tx.name}</strong>
                    <StatusBadge
                      label={tx.installmentCount > 1 ? `${tx.installmentNumber}/${tx.installmentCount}` : 'MENSAL (∞)'}
                      tone="blue"
                      palette={palette}
                    />
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11.5, color: palette.muted }}>
                      <MethodIcon kind={method?.kind} size={12} color={palette.muted} />
                      {method?.name ?? ''}
                    </span>
                  </div>
                  <span className="mono" style={{ fontWeight: 700, color: tx.type === 'income' ? palette.green : palette.red }}>
                    {formatBrl(tx.type === 'income' ? tx.amountCents : -tx.amountCents, tx.type === 'income')}
                  </span>
                </div>
              );
            })
          )}
        </div>

        <div style={{ padding: 14, background: palette.rowOdd }}>
          <div style={{ fontSize: 10.5, fontWeight: 700, color: palette.ink, marginBottom: 10 }}>
            AGENDA DE VENCIMENTOS
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 4, textAlign: 'center', marginBottom: 6 }}>
            {['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map((d, i) => (
              <span key={i} style={{ fontSize: 10, fontWeight: 700, color: palette.muted }}>{d}</span>
            ))}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 4 }}>
            {Array.from({ length: firstDay }).map((_, i) => <span key={`e-${i}`} />)}
            {Array.from({ length: totalDays }, (_, i) => i + 1).map((day) => {
              const hasDue = dueDays.has(day);
              return (
                <div
                  key={day}
                  className="mono"
                  style={{
                    height: 36,
                    borderRadius: 3,
                    border: `1px solid ${hasDue ? palette.amber : palette.grid}`,
                    background: hasDue ? palette.amberBg : palette.bg,
                    color: hasDue ? palette.amber : palette.ink,
                    fontSize: 11.5,
                    fontWeight: hasDue ? 700 : 500,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {day}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
