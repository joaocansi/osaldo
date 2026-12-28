import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import { CalendarDays, List, Plus } from 'lucide-react';
import { memo, useEffect, useMemo, useState } from 'react';
import {
  formatBrl,
  formatDayMonth,
  formatMonthLabel,
  type FinanceAccount,
  type FinanceTransaction,
  type FixedViewMode,
} from '../../api/types';
import { MobileTransactionSheet } from '../../components/mobile/MobileTransactionSheet';
import { LedgerButton } from '../../components/shared/LedgerButton';
import { MethodIcon } from '../../components/shared/MethodIcon';
import { StatusBadge } from '../../components/shared/StatusBadge';
import type { ClassicPalette } from '../../theme/classicTokens';
import { triggerHaptic } from '../../utils/haptics';

interface MobileFixedViewProps {
  rows: FinanceTransaction[];
  accounts: FinanceAccount[];
  monthKey: string;
  viewMode: FixedViewMode;
  palette: ClassicPalette;
  onChangeViewMode: (mode: FixedViewMode) => void;
  onNewFixed: (opts?: { mode?: 'recurring' | 'installment'; date?: string }) => void;
  onTogglePaid: (tx: FinanceTransaction) => void;
  onEditTx: (tx: FinanceTransaction) => void;
  onDeleteTx: (tx: FinanceTransaction) => void;
}

/**
 * Mobile Classic Fixed Monthly & Installments view with separate persisted
 * `Lista` and interactive `Agenda` views matching Desktop functionality.
 */
export const MobileFixedView = memo(function MobileFixedView({
  rows,
  accounts,
  monthKey,
  viewMode,
  palette,
  onChangeViewMode,
  onNewFixed,
  onTogglePaid,
  onEditTx,
  onDeleteTx,
}: MobileFixedViewProps) {
  const [filter, setFilter] = useState<'all' | 'recurring' | 'installment'>('all');
  const [activeTx, setActiveTx] = useState<FinanceTransaction | null>(null);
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
    const sorted = Array.from(byDay.keys()).sort((a, b) => a - b);
    if (sorted.length > 0) return sorted[0];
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
  const totalOut = rows.filter((r) => r.type === 'expense').reduce((s, r) => s + r.amountCents, 0);
  const defaultNewMode: 'recurring' | 'installment' =
    filter === 'installment' ? 'installment' : 'recurring';

  return (
    <div style={{ flex: 1, overflowY: 'auto', overscrollBehaviorY: 'contain', background: palette.canvas }}>
      {/* Top Action & View Mode Bar */}
      <div
        style={{
          padding: '8px 12px',
          background: palette.toolbar,
          borderBottom: `1px solid ${palette.border}`,
          display: 'flex',
          flexDirection: 'column',
          gap: 8,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
          <LedgerButton
            palette={palette}
            variant="primary"
            compact
            onClick={() => onNewFixed({ mode: defaultNewMode })}
          >
            <Plus size={13} /> Novo fixo
          </LedgerButton>

          {/* Persisted View Switcher */}
          <ToggleButtonGroup
            exclusive
            size="small"
            value={viewMode}
            onChange={(_e, next: FixedViewMode | null) => {
              if (next) onChangeViewMode(next);
            }}
            aria-label="Modo de visualização"
          >
            <ToggleButton value="list" sx={{ height: 30, px: '10px', gap: '4px', fontSize: 11.5 }}>
              <List size={13} /> Lista
            </ToggleButton>
            <ToggleButton value="calendar" sx={{ height: 30, px: '10px', gap: '4px', fontSize: 11.5 }}>
              <CalendarDays size={13} /> Agenda
            </ToggleButton>
          </ToggleButtonGroup>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6, flexWrap: 'wrap' }}>
          <div style={{ display: 'inline-flex', gap: 5 }}>
            {(['all', 'recurring', 'installment'] as const).map((f) => (
              <LedgerButton
                key={f}
                palette={palette}
                variant={filter === f ? 'primary' : 'secondary'}
                compact
                onClick={() => setFilter(f)}
              >
                {f === 'all' ? `Todos (${rows.length})` : f === 'recurring' ? 'Fixos' : 'Parcelas'}
              </LedgerButton>
            ))}
          </div>
          <span className="tabular" style={{ fontSize: 11.5, fontWeight: 700, color: palette.red }}>
            {formatBrl(-totalOut)}
          </span>
        </div>
      </div>

      {/* View Mode 1: List */}
      {viewMode === 'list' ? (
        filtered.length === 0 ? (
          <div style={{ padding: 28, textAlign: 'center', fontSize: 12.5, color: palette.muted }}>
            Nenhum lançamento fixo ou parcelado neste mês.
          </div>
        ) : (
          <div style={{ background: palette.bg }}>
            {filtered.map((tx, idx) => {
              const method = accMap.get(tx.accountId);
              return (
                <div
                  key={tx.id}
                  onClick={() => setActiveTx(tx)}
                  className="ledger-row"
                  style={{
                    padding: '10px 12px',
                    background: idx % 2 === 0 ? palette.rowEven : palette.rowOdd,
                    borderBottom: `1px solid ${palette.grid}`,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 5,
                    cursor: 'pointer',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 }}>
                    <div style={{ fontSize: 12.5, fontWeight: 700, color: palette.ink, lineHeight: 1.3, flex: 1 }}>
                      {tx.name}
                    </div>
                    <span
                      className="tabular"
                      style={{
                        fontSize: 13.5,
                        fontWeight: 800,
                        color: tx.type === 'income' ? palette.green : palette.red,
                        whiteSpace: 'nowrap',
                        flexShrink: 0,
                      }}
                    >
                      {formatBrl(tx.type === 'income' ? tx.amountCents : -tx.amountCents, tx.type === 'income')}
                    </span>
                  </div>
                  <div
                    style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', fontSize: 10.5, color: palette.muted }}
                  >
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
                    <span className="tabular">{formatDayMonth(tx.dueDate)}</span>
                    <span>·</span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                      <MethodIcon kind={method?.kind} size={10} color={palette.muted} />
                      <span>{method?.name ?? ''}</span>
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )
      ) : (
        /* View Mode 2: Interactive Mobile Calendar Agenda + Day Detail Card */
        <div style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <section
            style={{
              background: palette.bg,
              border: `1px solid ${palette.border}`,
              borderRadius: 4,
              padding: 10,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <span style={{ fontSize: 10.5, fontWeight: 700, color: palette.ink }}>
                AGENDA · {formatMonthLabel(monthKey).toUpperCase()}
              </span>
              <span style={{ display: 'inline-flex', gap: 8, fontSize: 10, color: palette.muted }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <span style={{ width: 7, height: 7, borderRadius: 2, background: palette.amber }} /> Pend.
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <span style={{ width: 7, height: 7, borderRadius: 2, background: palette.green }} /> Pago
                </span>
              </span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 4, textAlign: 'center', marginBottom: 4 }}>
              {['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map((d, i) => (
                <span key={i} style={{ fontSize: 10, fontWeight: 700, color: palette.muted }}>{d}</span>
              ))}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 4 }}>
              {Array.from({ length: firstDay }).map((_, i) => (
                <span key={`e-${i}`} />
              ))}
              {Array.from({ length: totalDays }, (_, i) => i + 1).map((day) => {
                const items = byDay.get(day) ?? [];
                const count = items.length;
                const hasPending = items.some((t) => t.status !== 'paid');
                const isSelected = day === selectedDay;
                const accent = hasPending ? palette.amber : palette.green;
                const bg =
                  count === 0
                    ? palette.bg
                    : hasPending
                      ? palette.amberBg
                      : palette.greenBg;

                const cellBorder = hasPending ? palette.amberBorder : palette.greenBorder;
                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => {
                      triggerHaptic('selection');
                      setSelectedDay(day);
                    }}
                    className="tabular"
                    style={{
                      height: 44,
                      borderRadius: 4,
                      border: isSelected
                        ? `2px solid ${palette.accentFg}`
                        : `1px solid ${count > 0 ? cellBorder : palette.grid}`,
                      background: bg,
                      color: count > 0 ? accent : palette.ink,
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 2,
                      padding: 2,
                      cursor: 'pointer',
                    }}
                  >
                    <span style={{ fontSize: 12, fontWeight: count > 0 || isSelected ? 700 : 500, lineHeight: 1 }}>
                      {day}
                    </span>
                    {count > 0 && (
                      <span
                        style={{
                          fontSize: 9.5,
                          fontWeight: 700,
                          minWidth: 16,
                          padding: '0 4px',
                          borderRadius: 8,
                          background: palette.dark ? (hasPending ? '#3A2F1F' : '#20382F') : accent,
                          color: palette.dark ? accent : '#FFFFFF',
                          border: palette.dark ? `1px solid ${cellBorder}` : 'none',
                          lineHeight: 1.35,
                        }}
                      >
                        {count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </section>

          {/* Selected Day Details Card */}
          <section
            style={{
              background: palette.bg,
              border: `1px solid ${palette.border}`,
              borderRadius: 4,
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                padding: '9px 12px',
                background: palette.head,
                borderBottom: `1px solid ${palette.border}`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
              }}
            >
              <div>
                <div style={{ fontSize: 12, fontWeight: 700, color: palette.ink }}>
                  Dia {String(selectedDay).padStart(2, '0')} · {formatMonthLabel(monthKey, true)}
                </div>
                <div style={{ fontSize: 10.5, color: palette.muted }}>
                  {selectedDayTxs.length === 0
                    ? 'Sem lançamentos'
                    : `${selectedDayTxs.length} ${selectedDayTxs.length === 1 ? 'lançamento' : 'lançamentos'}`}
                </div>
              </div>
              <LedgerButton
                palette={palette}
                variant="primary"
                compact
                onClick={() => onNewFixed({ mode: defaultNewMode, date: selectedDayIso })}
              >
                <Plus size={12} /> Dia {selectedDay}
              </LedgerButton>
            </div>

            {selectedDayTxs.length === 0 ? (
              <div style={{ padding: 18, textAlign: 'center', fontSize: 12, color: palette.muted }}>
                Nenhum lançamento fixo ou parcelado neste dia.
              </div>
            ) : (
              selectedDayTxs.map((tx, idx) => {
                const method = accMap.get(tx.accountId);
                return (
                  <div
                    key={tx.id}
                    onClick={() => setActiveTx(tx)}
                    className="ledger-row"
                    style={{
                      padding: '10px 12px',
                      background: idx % 2 === 0 ? palette.rowEven : palette.rowOdd,
                      borderBottom: `1px solid ${palette.grid}`,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 6,
                      cursor: 'pointer',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
                      <strong style={{ fontSize: 12.5, color: palette.ink, lineHeight: 1.3, flex: 1 }}>{tx.name}</strong>
                      <span
                        className="tabular"
                        style={{
                          fontSize: 13.5,
                          fontWeight: 800,
                          color: tx.type === 'income' ? palette.green : palette.red,
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {formatBrl(tx.type === 'income' ? tx.amountCents : -tx.amountCents, tx.type === 'income')}
                      </span>
                    </div>
                    <div
                      style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}
                    >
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
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 11, color: palette.muted }}>
                        <MethodIcon kind={method?.kind} size={11} color={palette.muted} />
                        {method?.name ?? ''}
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </section>
        </div>
      )}

      <MobileTransactionSheet
        tx={activeTx}
        accounts={accounts}
        palette={palette}
        onClose={() => setActiveTx(null)}
        onTogglePaid={onTogglePaid}
        onEdit={onEditTx}
        onDelete={onDeleteTx}
      />
    </div>
  );
});
