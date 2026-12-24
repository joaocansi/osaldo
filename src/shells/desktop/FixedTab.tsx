import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import { CalendarDays, List, Pencil, Plus, Trash2 } from 'lucide-react';
import { memo, useEffect, useMemo, useState } from 'react';
import {
  formatBrl,
  formatDayMonth,
  formatMonthLabel,
  type FinanceAccount,
  type FinanceTransaction,
  type FixedViewMode,
} from '../../api/types';
import { LedgerButton } from '../../components/shared/LedgerButton';
import { MethodIcon } from '../../components/shared/MethodIcon';
import { MonthStepper } from '../../components/shared/MonthStepper';
import { StatusBadge } from '../../components/shared/StatusBadge';
import { ToolbarDivider } from '../../components/shared/ToolbarDivider';
import type { ClassicPalette } from '../../theme/classicTokens';

interface FixedTabProps {
  rows: FinanceTransaction[];
  accounts: FinanceAccount[];
  monthKey: string;
  viewMode: FixedViewMode;
  palette: ClassicPalette;
  onChangeMonth: (mk: string) => void;
  onChangeViewMode: (mode: FixedViewMode) => void;
  onNewFixed: (opts?: { mode?: 'recurring' | 'installment'; date?: string }) => void;
  onTogglePaid: (tx: FinanceTransaction) => void;
  onEditTx: (tx: FinanceTransaction) => void;
  onDeleteTx: (tx: FinanceTransaction) => void;
}

/**
 * Desktop Classic Fixed Recurring & Installments tab with separate persisted
 * `Lista` and interactive `Agenda` views.
 * In `Agenda` mode, each day cell shows count/status feedback and clicking any
 * day inspects all fixed & installment items due on that exact date.
 */
export const FixedTab = memo(function FixedTab({
  rows,
  accounts,
  monthKey,
  viewMode,
  palette,
  onChangeMonth,
  onChangeViewMode,
  onNewFixed,
  onTogglePaid,
  onEditTx,
  onDeleteTx,
}: FixedTabProps) {
  const [filter, setFilter] = useState<'all' | 'recurring' | 'installment'>('all');
  const accMap = useMemo(() => new Map(accounts.map((a) => [a.id, a])), [accounts]);

  const filtered = useMemo(
    () =>
      rows.filter((r) => {
        if (filter === 'recurring') return Boolean(r.seriesId || r.recurrence === 'monthly');
        if (filter === 'installment') return r.installmentCount > 1;
        return true;
      }),
    [rows, filter],
  );

  const byDay = useMemo(() => {
    const map = new Map<number, FinanceTransaction[]>();
    for (const tx of filtered) {
      const day = Number(tx.dueDate.split('-')[2]);
      if (!day) continue;
      const list = map.get(day) ?? [];
      list.push(tx);
      map.set(day, list);
    }
    return map;
  }, [filtered]);

  const [y, m] = monthKey.split('-').map(Number);
  const firstDay = new Date(y, m - 1, 1).getDay();
  const totalDays = new Date(y, m, 0).getDate();

  const defaultDay = useMemo(() => {
    const sortedDays = Array.from(byDay.keys()).sort((a, b) => a - b);
    if (sortedDays.length > 0) return sortedDays[0];
    const now = new Date();
    if (now.getFullYear() === y && now.getMonth() + 1 === m) {
      return Math.min(totalDays, now.getDate());
    }
    return 1;
  }, [byDay, y, m, totalDays]);

  const [selectedDay, setSelectedDay] = useState<number>(defaultDay);

  useEffect(() => {
    setSelectedDay((prev) => {
      if (prev >= 1 && prev <= totalDays && (byDay.has(prev) || byDay.size === 0)) {
        return prev;
      }
      return defaultDay;
    });
  }, [monthKey, defaultDay, totalDays, byDay]);

  const selectedDayTxs = byDay.get(selectedDay) ?? [];
  const selectedDayIso = `${monthKey}-${String(selectedDay).padStart(2, '0')}`;
  const selectedDayNet = selectedDayTxs.reduce(
    (sum, t) => sum + (t.type === 'income' ? t.amountCents : -t.amountCents),
    0,
  );

  const fixedExpense = rows
    .filter((r) => r.type === 'expense' && (r.seriesId || r.recurrence === 'monthly'))
    .reduce((s, r) => s + r.amountCents, 0);
  const installmentExpense = rows
    .filter((r) => r.type === 'expense' && r.installmentCount > 1)
    .reduce((s, r) => s + r.amountCents, 0);

  const defaultNewMode: 'recurring' | 'installment' =
    filter === 'installment' ? 'installment' : 'recurring';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0, background: palette.bg }}>
      {/* Toolbar */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 8,
          padding: '8px 14px',
          background: palette.toolbar,
          borderBottom: `1px solid ${palette.border}`,
        }}
      >
        <div style={{ display: 'inline-flex', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
          <LedgerButton
            palette={palette}
            variant="primary"
            compact
            onClick={() => onNewFixed({ mode: defaultNewMode })}
          >
            <Plus size={13} /> Novo fixo / parcelado
          </LedgerButton>

          <ToolbarDivider palette={palette} />

          {(['all', 'recurring', 'installment'] as const).map((f) => (
            <LedgerButton
              key={f}
              palette={palette}
              variant={filter === f ? 'primary' : 'secondary'}
              compact
              onClick={() => setFilter(f)}
            >
              {f === 'all' ? `Todos (${rows.length})` : f === 'recurring' ? 'Fixos mensais (∞)' : 'Parcelados'}
            </LedgerButton>
          ))}
        </div>

        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          {/* Persisted View Mode Switcher: Lista vs Agenda */}
          <ToggleButtonGroup
            exclusive
            size="small"
            value={viewMode}
            onChange={(_e, next: FixedViewMode | null) => {
              if (next) onChangeViewMode(next);
            }}
            aria-label="Modo de visualização de fixos"
          >
            <ToggleButton value="list" sx={{ height: 28, px: '10px', gap: '5px', fontSize: 11.5 }}>
              <List size={13} /> Lista
            </ToggleButton>
            <ToggleButton value="calendar" sx={{ height: 28, px: '10px', gap: '5px', fontSize: 11.5 }}>
              <CalendarDays size={13} /> Agenda
            </ToggleButton>
          </ToggleButtonGroup>

          <ToolbarDivider palette={palette} />

          <MonthStepper monthKey={monthKey} onChangeMonth={onChangeMonth} palette={palette} />
        </div>
      </div>

      {/* KPI Strip */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', borderBottom: `1px solid ${palette.border}` }}>
        {[
          { l: 'FIXOS MENSAIS (SAÍDAS)', v: formatBrl(-fixedExpense), c: palette.red },
          { l: 'PARCELADOS NO MÊS', v: formatBrl(-installmentExpense), c: palette.amber },
          { l: 'TOTAL COMPROMETIDO', v: formatBrl(-(fixedExpense + installmentExpense)), c: palette.ink },
        ].map((k, i) => (
          <div key={k.l} style={{ padding: '10px 14px', borderRight: i < 2 ? `1px solid ${palette.grid}` : 'none' }}>
            <div style={{ fontSize: 9.5, fontWeight: 700, color: palette.muted }}>{k.l}</div>
            <div className="tabular" style={{ fontSize: 16, fontWeight: 700, color: k.c }}>{k.v}</div>
          </div>
        ))}
      </div>

      {/* View Mode 1: Full-width List */}
      {viewMode === 'list' ? (
        <div style={{ flex: 1, overflowY: 'auto' }}>
          {filtered.length === 0 ? (
            <div style={{ padding: 36, textAlign: 'center', color: palette.muted, fontSize: 13 }}>
              Nenhum lançamento fixo ou parcelado neste mês.
            </div>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5 }}>
              <thead>
                <tr
                  style={{
                    background: palette.head,
                    borderBottom: `1px solid ${palette.border}`,
                    fontSize: 10,
                    color: palette.muted,
                  }}
                >
                  <th style={{ padding: '8px 14px', textAlign: 'left', width: 90 }}>VENC.</th>
                  <th style={{ padding: '8px 10px', textAlign: 'left', width: 88 }}>SITUAÇÃO</th>
                  <th style={{ padding: '8px 12px', textAlign: 'left' }}>DESCRIÇÃO</th>
                  <th style={{ padding: '8px 12px', textAlign: 'left', width: 120 }}>REPETIÇÃO</th>
                  <th style={{ padding: '8px 12px', textAlign: 'left', width: 190 }}>MEIO</th>
                  <th style={{ padding: '8px 14px', textAlign: 'right', width: 135 }}>VALOR</th>
                  <th style={{ padding: '8px 14px', textAlign: 'right', width: 92 }}>AÇÕES</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((tx, idx) => {
                  const method = accMap.get(tx.accountId);
                  return (
                    <tr
                      key={tx.id}
                      className="ledger-row"
                      style={{
                        background: idx % 2 === 0 ? palette.rowEven : palette.rowOdd,
                        borderBottom: `1px solid ${palette.grid}`,
                      }}
                    >
                      <td className="tabular" style={{ padding: '9px 14px', fontSize: 12, color: palette.muted }}>
                        {formatDayMonth(tx.dueDate)}
                      </td>
                      <td style={{ padding: '9px 10px' }}>
                        <StatusBadge
                          label={tx.status === 'paid' ? 'PAGO' : 'PEND'}
                          tone={tx.status === 'paid' ? 'green' : 'amber'}
                          palette={palette}
                          onClick={() => onTogglePaid(tx)}
                        />
                      </td>
                      <td style={{ padding: '9px 12px' }}>
                        <strong style={{ color: palette.ink }}>{tx.name}</strong>
                        <span style={{ fontSize: 11, color: palette.muted, marginLeft: 8 }}>{tx.category}</span>
                      </td>
                      <td style={{ padding: '9px 12px' }}>
                        <StatusBadge
                          label={tx.installmentCount > 1 ? `${tx.installmentNumber}/${tx.installmentCount}` : 'MENSAL (∞)'}
                          tone="blue"
                          palette={palette}
                        />
                      </td>
                      <td style={{ padding: '9px 12px' }}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: palette.ink, fontSize: 12 }}>
                          <MethodIcon kind={method?.kind} size={13} color={palette.muted} />
                          {method?.name ?? ''}
                        </span>
                      </td>
                      <td
                        className="tabular"
                        style={{
                          padding: '9px 14px',
                          textAlign: 'right',
                          fontWeight: 700,
                          color: tx.type === 'income' ? palette.green : palette.red,
                        }}
                      >
                        {formatBrl(tx.type === 'income' ? tx.amountCents : -tx.amountCents, tx.type === 'income')}
                      </td>
                      <td style={{ padding: '9px 14px', textAlign: 'right' }}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          <button
                            type="button"
                            onClick={() => onEditTx(tx)}
                            title="Editar"
                            className="ledger-icon-btn"
                            style={{ border: 'none', background: 'transparent', color: palette.muted, cursor: 'pointer', padding: 4, display: 'inline-flex' }}
                          >
                            <Pencil size={13} />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteTx(tx)}
                            title="Excluir"
                            className="ledger-icon-btn ledger-icon-btn--danger"
                            style={{ border: 'none', background: 'transparent', color: palette.muted, cursor: 'pointer', padding: 4, display: 'inline-flex' }}
                          >
                            <Trash2 size={13} />
                          </button>
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      ) : (
        /* View Mode 2: Interactive Full Agenda + Selected Day Inspector */
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 370px', flex: 1, minHeight: 0 }}>
          <div style={{ overflowY: 'auto', padding: 16, background: palette.canvas, borderRight: `1px solid ${palette.border}`, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: palette.ink, letterSpacing: '0.03em' }}>
                AGENDA DE VENCIMENTOS · {formatMonthLabel(monthKey).toUpperCase()}
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 12, fontSize: 11, color: palette.muted }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                  <span style={{ width: 8, height: 8, borderRadius: 2, background: palette.amber }} /> Com pendências
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                  <span style={{ width: 8, height: 8, borderRadius: 2, background: palette.green }} /> Tudo pago
                </span>
              </span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 6, textAlign: 'center' }}>
              {['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map((d) => (
                <span key={d} style={{ fontSize: 10.5, fontWeight: 700, color: palette.muted, paddingBottom: 2 }}>
                  {d}
                </span>
              ))}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 6 }}>
              {Array.from({ length: firstDay }).map((_, i) => (
                <div key={`e-${i}`} style={{ minHeight: 84, borderRadius: 4, background: 'transparent' }} />
              ))}
              {Array.from({ length: totalDays }, (_, i) => i + 1).map((day) => {
                const items = byDay.get(day) ?? [];
                const count = items.length;
                const hasPending = items.some((t) => t.status !== 'paid');
                const isSelected = day === selectedDay;
                const dayOut = items
                  .filter((t) => t.type === 'expense')
                  .reduce((sum, t) => sum + t.amountCents, 0);
                const dayIn = items
                  .filter((t) => t.type === 'income')
                  .reduce((sum, t) => sum + t.amountCents, 0);

                const bg =
                  count === 0
                    ? palette.bg
                    : hasPending
                      ? palette.amberBg
                      : palette.greenBg;
                const accent = hasPending ? palette.amber : palette.green;
                const cellBorder = hasPending ? palette.amberBorder : palette.greenBorder;

                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => setSelectedDay(day)}
                    className="ledger-day-cell"
                    style={{
                      minHeight: 84,
                      padding: 7,
                      borderRadius: 4,
                      border: isSelected
                        ? `2px solid ${palette.accentFg}`
                        : `1px solid ${count > 0 ? cellBorder : palette.border}`,
                      background: bg,
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      alignItems: 'stretch',
                      textAlign: 'left',
                      cursor: 'pointer',
                      gap: 4,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 4 }}>
                      <span
                        className="tabular"
                        style={{
                          fontSize: 12.5,
                          fontWeight: count > 0 || isSelected ? 700 : 500,
                          color: count > 0 ? accent : palette.ink,
                        }}
                      >
                        {day}
                      </span>
                      {count > 0 && (
                        <span
                          className="tabular"
                          style={{
                            fontSize: 10,
                            fontWeight: 700,
                            padding: '1px 6px',
                            borderRadius: 10,
                            background: palette.dark ? (hasPending ? '#3A2F1F' : '#20382F') : accent,
                            color: palette.dark ? accent : '#FFFFFF',
                            border: palette.dark ? `1px solid ${cellBorder}` : 'none',
                            lineHeight: 1.4,
                          }}
                        >
                          {count} {count === 1 ? 'item' : 'itens'}
                        </span>
                      )}
                    </div>

                    {count > 0 ? (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                        {items.slice(0, 2).map((it) => (
                          <div
                            key={it.id}
                            style={{
                              fontSize: 10.5,
                              fontWeight: 600,
                              color: palette.ink,
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {it.name}
                          </div>
                        ))}
                        {count > 2 && (
                          <span style={{ fontSize: 10, color: palette.muted, fontWeight: 600 }}>
                            +{count - 2} mais
                          </span>
                        )}
                        <div
                          className="tabular"
                          style={{
                            fontSize: 10.5,
                            fontWeight: 700,
                            color: dayOut > 0 ? palette.red : palette.green,
                            marginTop: 2,
                          }}
                        >
                          {dayOut > 0 ? formatBrl(-dayOut) : formatBrl(dayIn, true)}
                        </div>
                      </div>
                    ) : (
                      <span style={{ fontSize: 10, color: palette.muted, opacity: 0.55 }}>—</span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Day Inspector Panel */}
          <div style={{ display: 'flex', flexDirection: 'column', minHeight: 0, background: palette.bg }}>
            <div
              style={{
                padding: '12px 14px',
                background: palette.head,
                borderBottom: `1px solid ${palette.border}`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
              }}
            >
              <div>
                <div style={{ fontSize: 12.5, fontWeight: 700, color: palette.ink }}>
                  Dia {String(selectedDay).padStart(2, '0')} · {formatMonthLabel(monthKey)}
                </div>
                <div style={{ fontSize: 11, color: palette.muted, marginTop: 2 }}>
                  {selectedDayTxs.length === 0
                    ? 'Nenhum vencimento neste dia'
                    : `${selectedDayTxs.length} ${selectedDayTxs.length === 1 ? 'lançamento agendado' : 'lançamentos agendados'}`}
                </div>
              </div>
              <LedgerButton
                palette={palette}
                variant="primary"
                compact
                onClick={() => onNewFixed({ mode: defaultNewMode, date: selectedDayIso })}
              >
                <Plus size={12} /> Novo dia {selectedDay}
              </LedgerButton>
            </div>

            <div style={{ flex: 1, overflowY: 'auto' }}>
              {selectedDayTxs.length === 0 ? (
                <div style={{ padding: 24, textAlign: 'center', color: palette.muted, fontSize: 12.5, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
                  <span>Nenhum lançamento fixo ou parcelado vence no dia {selectedDay}.</span>
                  <LedgerButton
                    palette={palette}
                    compact
                    onClick={() => onNewFixed({ mode: defaultNewMode, date: selectedDayIso })}
                  >
                    <Plus size={12} /> Agendar neste dia
                  </LedgerButton>
                </div>
              ) : (
                selectedDayTxs.map((tx, idx) => {
                  const method = accMap.get(tx.accountId);
                  return (
                    <div
                      key={tx.id}
                      style={{
                        padding: '11px 14px',
                        background: idx % 2 === 0 ? palette.rowEven : palette.rowOdd,
                        borderBottom: `1px solid ${palette.grid}`,
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 6,
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                        <strong style={{ fontSize: 13, color: palette.ink }}>{tx.name}</strong>
                        <span
                          className="tabular"
                          style={{
                            fontSize: 13,
                            fontWeight: 700,
                            color: tx.type === 'income' ? palette.green : palette.red,
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {formatBrl(tx.type === 'income' ? tx.amountCents : -tx.amountCents, tx.type === 'income')}
                        </span>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6, flexWrap: 'wrap' }}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                          <StatusBadge
                            label={tx.status === 'paid' ? 'PAGO' : 'PEND'}
                            tone={tx.status === 'paid' ? 'green' : 'amber'}
                            palette={palette}
                            onClick={() => onTogglePaid(tx)}
                          />
                          <StatusBadge
                            label={tx.installmentCount > 1 ? `${tx.installmentNumber}/${tx.installmentCount}` : 'MENSAL (∞)'}
                            tone="blue"
                            palette={palette}
                          />
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 11.5, color: palette.muted }}>
                            <MethodIcon kind={method?.kind} size={12} color={palette.muted} />
                            {method?.name ?? ''}
                          </span>
                        </span>

                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          <button
                            type="button"
                            onClick={() => onEditTx(tx)}
                            title="Editar"
                            style={{ border: 'none', background: 'transparent', color: palette.muted, cursor: 'pointer', padding: 3 }}
                          >
                            <Pencil size={13} />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteTx(tx)}
                            title="Excluir"
                            style={{ border: 'none', background: 'transparent', color: palette.muted, cursor: 'pointer', padding: 3 }}
                          >
                            <Trash2 size={13} />
                          </button>
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {selectedDayTxs.length > 0 && (
              <div
                style={{
                  padding: '10px 14px',
                  background: palette.toolbar,
                  borderTop: `1px solid ${palette.border}`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  fontSize: 12,
                }}
              >
                <span style={{ fontWeight: 700, color: palette.muted }}>SALDO DO DIA</span>
                <strong
                  className="tabular"
                  style={{ color: selectedDayNet >= 0 ? palette.green : palette.red }}
                >
                  {formatBrl(selectedDayNet, true)}
                </strong>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
});
