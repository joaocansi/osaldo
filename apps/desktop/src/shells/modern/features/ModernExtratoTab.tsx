import { CalendarDays, CheckCircle2, Clock, Download, List, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { formatBRL, formatShortDate, type FinanceTransaction } from '@saldo/core';
import type { ModernPalette } from '@saldo/design-tokens';
import { useAgendaView, useLedgerRegister, useSaldo } from '@saldo/shared-hooks';
import { CategoryIcon } from '../ui/CategoryIcons';
import { ModernButton } from '../ui/ModernButton';
import { ModernCard } from '../ui/ModernCard';
import { ModernMonthStepper } from '../ui/ModernMonthStepper';

const WEEKDAYS = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'] as const;

/**
 * Flutter-faithful Modern `Extrato` with persistent `Lista | Agenda` view mode,
 * search & status filters, CSV export, and Google Calendar-style monthly grid
 * whose selected day pre-fills the date of new transactions.
 */
export function ModernExtratoTab({
  p,
  viewMode,
  onViewModeChange,
  onNewTxAtDate,
  onEditTx,
  onDeleteTx,
}: {
  p: ModernPalette;
  viewMode: 'list' | 'agenda';
  onViewModeChange: (m: 'list' | 'agenda') => void;
  onNewTxAtDate: (isoDate?: string) => void;
  onEditTx: (tx: FinanceTransaction) => void;
  onDeleteTx: (tx: FinanceTransaction) => void;
}) {
  const { month, setMonth } = useSaldo();
  const ledger = useLedgerRegister();
  const agenda = useAgendaView(ledger.filtered);

  const [yStr, mStr] = month.split('-');
  const year = Number(yStr);
  const monthIdx = Number(mStr) - 1;
  const daysInMonth = new Date(year, monthIdx + 1, 0).getDate();
  const firstDow = (new Date(year, monthIdx, 1).getDay() + 6) % 7; // Mon=0..Sun=6
  const selectedTxs = agenda.selectedDate ? (agenda.byDate.get(agenda.selectedDate) ?? []) : [];

  const handleCsv = () => {
    void navigator.clipboard?.writeText(ledger.buildCsv());
  };

  return (
    <div style={{ maxWidth: 1200, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
        <h1 style={{ margin: 0, flex: 1, fontSize: 24, fontWeight: 800, letterSpacing: '-0.02em', color: p.ink }}>
          Extrato
        </h1>
        <div style={{ display: 'inline-flex', background: p.surface, border: `1px solid ${p.border}`, borderRadius: 12, padding: 3, gap: 2 }}>
          <button
            type="button"
            onClick={() => onViewModeChange('list')}
            style={{
              height: 32,
              padding: '0 12px',
              borderRadius: 9,
              border: 'none',
              background: viewMode === 'list' ? p.primary : 'transparent',
              color: viewMode === 'list' ? p.onPrimary : p.muted,
              fontSize: 12.5,
              fontWeight: 600,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              cursor: 'pointer',
            }}
          >
            <List size={14} /> Lista
          </button>
          <button
            type="button"
            onClick={() => onViewModeChange('agenda')}
            style={{
              height: 32,
              padding: '0 12px',
              borderRadius: 9,
              border: 'none',
              background: viewMode === 'agenda' ? p.primary : 'transparent',
              color: viewMode === 'agenda' ? p.onPrimary : p.muted,
              fontSize: 12.5,
              fontWeight: 600,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              cursor: 'pointer',
            }}
          >
            <CalendarDays size={14} /> Agenda
          </button>
        </div>
        <ModernMonthStepper p={p} month={month} onChange={setMonth} />
        <ModernButton p={p} label="CSV" icon={<Download size={14} />} disabled={ledger.filtered.length === 0} onClick={handleCsv} />
        <ModernButton
          p={p}
          label="Lançamento"
          icon={<Plus size={16} />}
          primary
          onClick={() => onNewTxAtDate(agenda.selectedDate ?? undefined)}
        />
      </div>

      {/* Filter Bar */}
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
        <div style={{ flex: '1 1 260px', height: 38, background: p.surface, border: `1px solid ${p.border}`, borderRadius: 12, display: 'flex', alignItems: 'center', padding: '0 12px', gap: 8 }}>
          <Search size={15} color={p.muted} />
          <input
            value={ledger.query}
            onChange={(e) => ledger.setQuery(e.target.value)}
            placeholder="Buscar descrição, categoria ou conta..."
            style={{ border: 'none', outline: 'none', background: 'transparent', color: p.ink, fontSize: 13, width: '100%' }}
          />
        </div>
        {(['all', 'paid', 'pending'] as const).map((st) => (
          <ModernButton
            key={st}
            p={p}
            label={st === 'all' ? 'Todos' : st === 'paid' ? 'Pagos' : 'Pendentes'}
            compact
            primary={ledger.statusFilter === st}
            onClick={() => ledger.setStatusFilter(st)}
          />
        ))}
      </div>

      {viewMode === 'agenda' ? (
        <div style={{ display: 'grid', gridTemplateColumns: '1.65fr 1fr', gap: 16, alignItems: 'start' }}>
          <ModernCard p={p} style={{ padding: 16 }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 6, marginBottom: 8 }}>
              {WEEKDAYS.map((w) => (
                <div key={w} style={{ textAlign: 'center', fontSize: 11.5, fontWeight: 700, color: p.muted }}>{w}</div>
              ))}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 6 }}>
              {Array.from({ length: firstDow }, (_, idx) => <div key={`empty-${idx}`} />)}
              {Array.from({ length: daysInMonth }, (_, i) => {
                const day = String(i + 1).padStart(2, '0');
                const iso = `${month}-${day}`;
                const txs = agenda.byDate.get(iso) ?? [];
                const isSel = agenda.selectedDate === iso;
                const expSum = txs.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amountCents, 0);
                const incSum = txs.filter((t) => t.type === 'income').reduce((s, t) => s + t.amountCents, 0);
                return (
                  <button
                    key={iso}
                    type="button"
                    onClick={() => agenda.setSelectedDate(iso)}
                    style={{
                      minHeight: 74,
                      padding: 7,
                      borderRadius: 11,
                      background: isSel ? `${p.blue}18` : p.surfaceAlt,
                      border: `1px solid ${isSel ? p.blue : p.border}`,
                      color: p.ink,
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'flex-start',
                      gap: 4,
                      cursor: 'pointer',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', alignItems: 'center' }}>
                      <span style={{ fontSize: 12, fontWeight: 700, color: isSel ? p.blue : p.ink }}>{day}</span>
                      {txs.length > 0 && (
                        <span style={{ fontSize: 10, fontWeight: 700, padding: '1px 5px', borderRadius: 99, background: `${p.blue}22`, color: p.blue }}>
                          {txs.length}
                        </span>
                      )}
                    </div>
                    {incSum > 0 && <span style={{ fontSize: 10.5, fontWeight: 700, color: p.green }}>+{formatBRL(incSum)}</span>}
                    {expSum > 0 && <span style={{ fontSize: 10.5, fontWeight: 700, color: p.red }}>-{formatBRL(expSum)}</span>}
                  </button>
                );
              })}
            </div>
          </ModernCard>

          <ModernCard p={p} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <strong style={{ fontSize: 15, color: p.ink }}>
                  {agenda.selectedDate ? formatShortDate(agenda.selectedDate) : 'Selecione um dia'}
                </strong>
                <div style={{ fontSize: 12, color: p.muted }}>
                  {agenda.selectedDate ? `${selectedTxs.length} lançamentos neste dia` : 'Clique no calendário para filtrar'}
                </div>
              </div>
              {agenda.selectedDate && (
                <ModernButton p={p} label="+ Lançar" compact primary onClick={() => onNewTxAtDate(agenda.selectedDate ?? undefined)} />
              )}
            </div>
            {selectedTxs.map((tx) => (
              <div key={tx.id} style={{ display: 'flex', alignItems: 'center', gap: 10, paddingBottom: 8, borderBottom: `1px solid ${p.border}` }}>
                <CategoryIcon category={tx.category} size={15} color={p.muted} />
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 13, fontWeight: 600, color: p.ink }}>{tx.name}</div>
                  <div style={{ fontSize: 11.5, color: p.muted }}>{tx.category}</div>
                </div>
                <strong style={{ fontSize: 13, color: tx.type === 'income' ? p.green : p.red, fontVariantNumeric: 'tabular-nums' }}>
                  {tx.type === 'income' ? '+' : '-'}{formatBRL(tx.amountCents)}
                </strong>
              </div>
            ))}
          </ModernCard>
        </div>
      ) : (
        <ModernCard p={p} style={{ padding: 0, overflow: 'hidden' }}>
          {ledger.filtered.length === 0 ? (
            <div style={{ padding: 36, textAlign: 'center', color: p.muted, fontSize: 13.5 }}>
              Nenhum lançamento encontrado para os filtros atuais.
            </div>
          ) : (
            ledger.filtered.map((tx) => {
              const paid = tx.status === 'paid';
              return (
                <div key={tx.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 18px', borderBottom: `1px solid ${p.border}` }}>
                  <div style={{ width: 34, height: 34, borderRadius: 10, background: p.surfaceAlt, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
                    <CategoryIcon category={tx.category} size={15} color={p.muted} />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 14, fontWeight: 600, color: p.ink }}>
                      {tx.name}
                      {tx.installmentCount > 1 ? ` (${tx.installmentNumber}/${tx.installmentCount})` : ''}
                      {tx.seriesId ? ' · Mensal' : ''}
                    </div>
                    <div style={{ fontSize: 12, color: p.muted }}>
                      {formatShortDate(tx.date)} · {tx.category} · {ledger.accountById.get(tx.accountId)?.name ?? 'Conta removida'}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => void ledger.togglePaid(tx)}
                    style={{
                      padding: '4px 10px',
                      borderRadius: 99,
                      border: `1px solid ${paid ? `${p.green}44` : `${p.amber}44`}`,
                      background: paid ? `${p.green}18` : `${p.amber}18`,
                      color: paid ? p.green : p.amber,
                      fontSize: 11.5,
                      fontWeight: 700,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4,
                      cursor: 'pointer',
                    }}
                  >
                    {paid ? <CheckCircle2 size={12} /> : <Clock size={12} />}
                    {paid ? 'Pago' : tx.projected ? 'Previsto' : 'Pendente'}
                  </button>
                  <strong style={{ minWidth: 110, textAlign: 'right', fontSize: 14, fontVariantNumeric: 'tabular-nums', color: tx.type === 'income' ? p.green : p.red }}>
                    {tx.type === 'income' ? '+' : '-'}{formatBRL(tx.amountCents)}
                  </strong>
                  <button type="button" title="Editar" onClick={() => onEditTx(tx)} style={{ background: 'none', border: 'none', color: p.muted, cursor: 'pointer' }}>
                    <Pencil size={14} />
                  </button>
                  <button type="button" title="Excluir" onClick={() => onDeleteTx(tx)} style={{ background: 'none', border: 'none', color: p.muted, cursor: 'pointer' }}>
                    <Trash2 size={15} />
                  </button>
                </div>
              );
            })
          )}
        </ModernCard>
      )}
    </div>
  );
}
