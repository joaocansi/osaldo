import ButtonBase from '@mui/material/ButtonBase';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import { CalendarDays, List, Plus } from 'lucide-react';
import { memo, useEffect, useMemo, useState } from 'react';
import {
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
import { usePrivacyMode } from '../../hooks/usePrivacyMode';
import type { ClassicPalette } from '../../theme/classicTokens';
import { triggerHaptic } from '../../utils/haptics';

const VIEW_TOGGLE_SX = { height: 30, px: '10px', gap: '4px', fontSize: 11.5 } as const;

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
  const { maskBrl } = usePrivacyMode();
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
    <div className="flex-1 overflow-y-auto overscroll-y-contain bg-saldo-canvas">
      {/* Top Action & View Mode Bar */}
      <div className="flex flex-col gap-2 border-b border-saldo-border bg-saldo-toolbar px-3 py-2">
        <div className="flex items-center justify-between gap-2">
          <LedgerButton
            palette={palette}
            variant="primary"
            compact
            onClick={() => onNewFixed({ mode: defaultNewMode })}
          >
            <Plus size={13} /> Novo fixo
          </LedgerButton>

          <ToggleButtonGroup
            exclusive
            size="small"
            value={viewMode}
            onChange={(_e, next: FixedViewMode | null) => {
              if (next) {
                triggerHaptic('selection');
                onChangeViewMode(next);
              }
            }}
            aria-label="Modo de visualização"
          >
            <ToggleButton value="list" sx={VIEW_TOGGLE_SX}>
              <List size={13} /> Lista
            </ToggleButton>
            <ToggleButton value="calendar" sx={VIEW_TOGGLE_SX}>
              <CalendarDays size={13} /> Agenda
            </ToggleButton>
          </ToggleButtonGroup>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-1.5">
          <div className="inline-flex gap-1.5">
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
          <span className="tabular text-[11.5px] font-bold text-saldo-red">
            {maskBrl(-totalOut)}
          </span>
        </div>
      </div>

      {/* View Mode 1: List */}
      {viewMode === 'list' ? (
        filtered.length === 0 ? (
          <div className="flex flex-col items-center gap-3 px-6 py-9 text-center">
            <span className="text-[12.5px] text-saldo-muted">
              Nenhum lançamento fixo ou parcelado neste mês.
            </span>
            <LedgerButton
              palette={palette}
              variant="primary"
              compact
              onClick={() => onNewFixed({ mode: defaultNewMode })}
            >
              <Plus size={13} /> Novo fixo
            </LedgerButton>
          </div>
        ) : (
          <div className="bg-saldo-bg">
            {filtered.map((tx, idx) => {
              const method = accMap.get(tx.accountId);
              return (
                <div
                  key={tx.id}
                  onClick={() => setActiveTx(tx)}
                  className={`ledger-row flex cursor-pointer flex-col gap-1.5 border-b border-saldo-grid px-3 py-2.5 ${
                    idx % 2 === 0 ? 'bg-saldo-row-even' : 'bg-saldo-row-odd'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="flex-1 text-[12.5px] font-bold leading-[1.3] text-saldo-ink">
                      {tx.name}
                    </div>
                    <span
                      className={`tabular shrink-0 whitespace-nowrap text-[13.5px] font-extrabold ${
                        tx.type === 'income' ? 'text-saldo-green' : 'text-saldo-red'
                      }`}
                    >
                      {maskBrl(
                        tx.type === 'income' ? tx.amountCents : -tx.amountCents,
                        tx.type === 'income',
                      )}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 text-[10.5px] text-saldo-muted">
                    <StatusBadge
                      label={tx.status === 'paid' ? 'PAGO' : 'PEND'}
                      tone={tx.status === 'paid' ? 'green' : 'amber'}
                      palette={palette}
                      onClick={() => onTogglePaid(tx)}
                    />
                    <StatusBadge
                      label={
                        tx.installmentCount > 1
                          ? `${tx.installmentNumber}/${tx.installmentCount}`
                          : 'MENSAL (∞)'
                      }
                      tone="blue"
                      palette={palette}
                    />
                    <span className="tabular">{formatDayMonth(tx.dueDate)}</span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1">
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
        <div className="flex flex-col gap-3 p-3">
          <section className="rounded border border-saldo-border bg-saldo-bg p-2.5">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-[10.5px] font-bold text-saldo-ink">
                AGENDA · {formatMonthLabel(monthKey).toUpperCase()}
              </span>
              <span className="inline-flex gap-2 text-[10px] text-saldo-muted">
                <span className="inline-flex items-center gap-1">
                  <span className="h-[7px] w-[7px] rounded-sm bg-saldo-amber" /> Pend.
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-[7px] w-[7px] rounded-sm bg-saldo-green" /> Pago
                </span>
              </span>
            </div>

            <div className="mb-1 grid grid-cols-7 gap-1 text-center">
              {['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map((d, i) => (
                <span key={i} className="text-[10px] font-bold text-saldo-muted">
                  {d}
                </span>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1">
              {Array.from({ length: firstDay }).map((_, i) => (
                <span key={`e-${i}`} />
              ))}
              {Array.from({ length: totalDays }, (_, i) => i + 1).map((day) => {
                const items = byDay.get(day) ?? [];
                const count = items.length;
                const hasPending = items.some((t) => t.status !== 'paid');
                const isSelected = day === selectedDay;

                const cellColors =
                  count === 0
                    ? 'bg-saldo-bg text-saldo-ink border-saldo-grid'
                    : hasPending
                      ? 'bg-saldo-amber-bg text-saldo-amber border-saldo-amber-border'
                      : 'bg-saldo-green-bg text-saldo-green border-saldo-green-border';

                return (
                  <ButtonBase
                    key={day}
                    type="button"
                    onClick={() => {
                      triggerHaptic('selection');
                      setSelectedDay(day);
                    }}
                    className={`tabular ledger-day-cell flex h-11 cursor-pointer flex-col items-center justify-center gap-0.5 rounded p-0.5 ${cellColors} ${
                      isSelected ? 'border-2 border-saldo-accent-fg' : 'border'
                    }`}
                  >
                    <span
                      className={`text-xs leading-none ${
                        count > 0 || isSelected ? 'font-bold' : 'font-medium'
                      }`}
                    >
                      {day}
                    </span>
                    {count > 0 && (
                      <span
                        className={`min-w-4 rounded-full px-1 text-[9.5px] font-bold leading-[1.35] ${
                          hasPending
                            ? 'bg-saldo-amber text-white'
                            : 'bg-saldo-green text-white'
                        }`}
                      >
                        {count}
                      </span>
                    )}
                  </ButtonBase>
                );
              })}
            </div>
          </section>

          {/* Selected Day Details Card */}
          <section className="overflow-hidden rounded border border-saldo-border bg-saldo-bg">
            <div className="flex items-center justify-between gap-2 border-b border-saldo-border bg-saldo-head px-3 py-2">
              <div>
                <div className="text-xs font-bold text-saldo-ink">
                  Dia {String(selectedDay).padStart(2, '0')} · {formatMonthLabel(monthKey, true)}
                </div>
                <div className="text-[10.5px] text-saldo-muted">
                  {selectedDayTxs.length === 0
                    ? 'Sem lançamentos'
                    : `${selectedDayTxs.length} ${
                        selectedDayTxs.length === 1 ? 'lançamento' : 'lançamentos'
                      }`}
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
              <div className="px-4 py-5 text-center text-xs text-saldo-muted">
                Nenhum lançamento fixo ou parcelado neste dia.
              </div>
            ) : (
              selectedDayTxs.map((tx, idx) => {
                const method = accMap.get(tx.accountId);
                return (
                  <div
                    key={tx.id}
                    onClick={() => setActiveTx(tx)}
                    className={`ledger-row flex cursor-pointer flex-col gap-1.5 border-b border-saldo-grid px-3 py-2.5 last:border-b-0 ${
                      idx % 2 === 0 ? 'bg-saldo-row-even' : 'bg-saldo-row-odd'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2.5">
                      <strong className="flex-1 text-[12.5px] leading-[1.3] text-saldo-ink">
                        {tx.name}
                      </strong>
                      <span
                        className={`tabular whitespace-nowrap text-[13.5px] font-extrabold ${
                          tx.type === 'income' ? 'text-saldo-green' : 'text-saldo-red'
                        }`}
                      >
                        {maskBrl(
                          tx.type === 'income' ? tx.amountCents : -tx.amountCents,
                          tx.type === 'income',
                        )}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <StatusBadge
                        label={tx.status === 'paid' ? 'PAGO' : 'PEND'}
                        tone={tx.status === 'paid' ? 'green' : 'amber'}
                        palette={palette}
                        onClick={() => onTogglePaid(tx)}
                      />
                      <StatusBadge
                        label={
                          tx.installmentCount > 1
                            ? `${tx.installmentNumber}/${tx.installmentCount}`
                            : 'MENSAL (∞)'
                        }
                        tone="blue"
                        palette={palette}
                      />
                      <span className="inline-flex items-center gap-1 text-[11px] text-saldo-muted">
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
