import { ArrowLeftRight, ListTree, Pencil, Search, Terminal, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  formatBrl,
  formatDayMonth,
  formatMonthLabel,
  formatPlainNumber,
  type DashboardViewDto,
  type FinanceAccount,
  type FinanceTransaction,
} from '../../api/types';
import { MobileBottomSheet } from '../../components/mobile/MobileBottomSheet';
import { CategoryIcon } from '../../components/shared/CategoryIcon';
import { LedgerButton } from '../../components/shared/LedgerButton';
import { MethodIcon } from '../../components/shared/MethodIcon';
import { StatusBadge } from '../../components/shared/StatusBadge';
import type { ClassicPalette } from '../../theme/classicTokens';

interface MobileRazaoViewProps {
  dashboard: DashboardViewDto;
  accounts: FinanceAccount[];
  selectedAccountId: string | null;
  palette: ClassicPalette;
  onSelectAccount: (id: string | null) => void;
  onTransfer: () => void;
  onOpenConsultas: () => void;
  onOpenAnalytics: () => void;
  onTogglePaid: (tx: FinanceTransaction) => void;
  onEditTx: (tx: FinanceTransaction) => void;
  onDeleteTx: (tx: FinanceTransaction) => void;
}

/**
 * Mobile Classic `Razão` view:
 * - 2x3 KPI accounting grid
 * - Quick toolbar (`Plano de Contas` bottom sheet, `Transferir`, `Comando`)
 * - Dense 2-line rows displaying neutral `CategoryIcon` AND left-side `MethodIcon`
 *   distinguishing Accounts vs Credit Cards unambiguously
 */
export function MobileRazaoView({
  dashboard,
  accounts,
  selectedAccountId,
  palette,
  onSelectAccount,
  onTransfer,
  onOpenConsultas,
  onOpenAnalytics,
  onTogglePaid,
  onEditTx,
  onDeleteTx,
}: MobileRazaoViewProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'paid' | 'pending'>('all');
  const [planoOpen, setPlanoOpen] = useState(false);

  const accountMap = useMemo(() => new Map(accounts.map((a) => [a.id, a])), [accounts]);
  const selectedAcc = selectedAccountId ? accountMap.get(selectedAccountId) : null;

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return dashboard.ledgerRows.filter(({ tx }) => {
      if (statusFilter === 'paid' && tx.status !== 'paid') return false;
      if (statusFilter === 'pending' && tx.status === 'paid') return false;
      if (!q) return true;
      const method = accountMap.get(tx.accountId)?.name.toLowerCase() ?? '';
      return (
        tx.name.toLowerCase().includes(q) ||
        tx.category.toLowerCase().includes(q) ||
        method.includes(q)
      );
    });
  }, [dashboard.ledgerRows, search, statusFilter, accountMap]);

  const marginPct =
    dashboard.monthIncomeCents > 0
      ? ((dashboard.netResultCents / dashboard.monthIncomeCents) * 100).toFixed(1)
      : '0.0';

  const kpis = [
    { l: 'SALDO DISPONÍVEL', v: formatBrl(dashboard.availableBalanceCents), s: `${dashboard.accountOverviews.length} contas`, c: palette.ink },
    { l: 'ENTRADAS', v: formatBrl(dashboard.monthIncomeCents, true), s: 'Receitas', c: palette.green },
    { l: 'SAÍDAS', v: formatBrl(-dashboard.monthExpenseCents), s: `${formatBrl(dashboard.unpaidExpenseCents)} pend.`, c: palette.red },
    { l: 'FATURAS ABERTAS', v: formatBrl(dashboard.openCardsCents), s: `${dashboard.cardSummaries.length} cartões`, c: dashboard.openCardsCents > 0 ? palette.red : palette.green },
    { l: 'RESULTADO', v: formatBrl(dashboard.netResultCents, true), s: `Margem ${marginPct}%`, c: dashboard.netResultCents >= 0 ? palette.green : palette.red },
    { l: 'PROJETADO FIM', v: formatBrl(dashboard.projectedEndOfMonthCents), s: 'Após pend. + fat.', c: palette.blue },
  ];

  return (
    <div style={{ flex: 1, overflowY: 'auto', background: palette.bg }}>
      {/* 2x3 KPI Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', borderBottom: `1px solid ${palette.border}` }}>
        {kpis.map((k, idx) => (
          <div
            key={k.l}
            style={{
              padding: '7px 8px',
              borderRight: idx % 3 < 2 ? `1px solid ${palette.grid}` : 'none',
              borderBottom: idx < 3 ? `1px solid ${palette.grid}` : 'none',
            }}
          >
            <div style={{ fontSize: 8.5, fontWeight: 700, color: palette.muted }}>{k.l}</div>
            <div className="mono" style={{ fontSize: 12, fontWeight: 700, color: k.c, marginTop: 2 }}>
              {k.v}
            </div>
            <div style={{ fontSize: 9.5, color: palette.muted }}>{k.s}</div>
          </div>
        ))}
      </div>

      {/* Compact Action & Filter Toolbar */}
      <div style={{ padding: '8px 10px', background: palette.toolbar, borderBottom: `1px solid ${palette.border}`, display: 'flex', flexDirection: 'column', gap: 7 }}>
        <div style={{ display: 'flex', gap: 6 }}>
          <LedgerButton palette={palette} compact onClick={() => setPlanoOpen(true)} style={{ flex: 1 }}>
            <ListTree size={13} /> {selectedAcc ? selectedAcc.name : 'Plano de Contas'}
          </LedgerButton>
          <LedgerButton palette={palette} compact onClick={onTransfer}>
            <ArrowLeftRight size={13} /> Transferir
          </LedgerButton>
          <LedgerButton palette={palette} compact onClick={onOpenConsultas}>
            <Terminal size={13} /> Comando
          </LedgerButton>
        </div>

        <div style={{ display: 'flex', gap: 6 }}>
          <div
            style={{
              flex: 1,
              height: 34,
              padding: '0 9px',
              borderRadius: 3,
              border: `1px solid ${palette.border}`,
              background: palette.bg,
              display: 'flex',
              alignItems: 'center',
              gap: 6,
            }}
          >
            <Search size={13} color={palette.muted} />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filtrar descrição, categoria, meio..."
              style={{ flex: 1, border: 'none', outline: 'none', background: 'transparent', color: palette.ink, fontSize: 12 }}
            />
          </div>
          <LedgerButton
            palette={palette}
            compact
            onClick={() =>
              setStatusFilter((s) => (s === 'all' ? 'pending' : s === 'pending' ? 'paid' : 'all'))
            }
          >
            {statusFilter === 'all' ? 'Todos ▾' : statusFilter === 'paid' ? 'Pagos ▾' : 'Pend. ▾'}
          </LedgerButton>
        </div>
      </div>

      {/* Ledger Header */}
      <div
        style={{
          padding: '7px 10px',
          background: palette.head,
          borderBottom: `1px solid ${palette.border}`,
          display: 'flex',
          justifyContent: 'space-between',
          fontSize: 10,
          fontWeight: 700,
          color: palette.ink,
        }}
      >
        <span>RAZÃO DE LANÇAMENTOS ({filteredRows.length})</span>
        <span className="mono" style={{ color: palette.muted }}>
          Base: {formatPlainNumber(dashboard.openingBaseCents)}
        </span>
      </div>

      {/* Ledger Rows */}
      {filteredRows.length === 0 ? (
        <div style={{ padding: 28, textAlign: 'center', fontSize: 12.5, color: palette.muted }}>
          Nenhum lançamento neste período.
        </div>
      ) : (
        filteredRows.map(({ tx, runningBalanceCents }, idx) => {
          const method = accountMap.get(tx.accountId);
          const isIncome = tx.type === 'income';
          return (
            <div
              key={tx.id}
              style={{
                padding: '9px 10px',
                background: idx % 2 === 0 ? palette.rowEven : palette.rowOdd,
                borderBottom: `1px solid ${palette.grid}`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 7, minWidth: 0, flex: 1 }}>
                <StatusBadge
                  label={tx.status === 'paid' ? 'PAGO' : 'PEND'}
                  tone={tx.status === 'paid' ? 'green' : 'amber'}
                  palette={palette}
                  onClick={() => onTogglePaid(tx)}
                />
                <span
                  style={{
                    width: 26,
                    height: 26,
                    borderRadius: 3,
                    background: palette.toolbar,
                    border: `1px solid ${palette.grid}`,
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <CategoryIcon category={tx.category} size={13} color={palette.muted} />
                </span>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div
                    style={{
                      fontSize: 12,
                      fontWeight: 600,
                      color: palette.ink,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {tx.name}
                    {tx.recurrence === 'monthly' ? ' · Mensal' : ''}
                    {tx.installmentCount > 1 ? ` [${tx.installmentNumber}/${tx.installmentCount}]` : ''}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 10, color: palette.muted, marginTop: 2 }}>
                    <span className="mono">{formatDayMonth(tx.date)}</span>
                    <span>·</span>
                    <span>{tx.category}</span>
                    <span>·</span>
                    {/* Left-side neutral icon clearly distinguishing Conta vs Cartão */}
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                      <MethodIcon kind={method?.kind} size={10} color={palette.muted} />
                      <span>{method?.name ?? 'Removido'}</span>
                    </span>
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                <div style={{ textAlign: 'right' }}>
                  <div
                    className="mono"
                    style={{
                      fontSize: 12.5,
                      fontWeight: 700,
                      color: isIncome ? palette.green : palette.red,
                    }}
                  >
                    {isIncome ? `+${formatPlainNumber(tx.amountCents)}` : `-${formatPlainNumber(tx.amountCents)}`}
                  </div>
                  <div className="mono" style={{ fontSize: 9.5, color: palette.muted }}>
                    Acum. {formatPlainNumber(runningBalanceCents)}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onEditTx(tx)}
                  aria-label="Editar"
                  style={{ border: 'none', background: 'transparent', color: palette.muted, padding: 3, cursor: 'pointer' }}
                >
                  <Pencil size={13} />
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteTx(tx)}
                  aria-label="Excluir"
                  style={{ border: 'none', background: 'transparent', color: palette.muted, padding: 3, cursor: 'pointer' }}
                >
                  <Trash2 size={13} />
                </button>
              </div>
            </div>
          );
        })
      )}

      {/* 4-Month Projection Strip */}
      <div
        style={{
          padding: '7px 10px',
          background: palette.head,
          borderTop: `1px solid ${palette.border}`,
          borderBottom: `1px solid ${palette.border}`,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          fontSize: 10,
          fontWeight: 700,
          color: palette.ink,
        }}
      >
        <span>PROJEÇÃO TRIMESTRAL (4 MESES)</span>
        <button
          type="button"
          onClick={onOpenAnalytics}
          style={{ border: 'none', background: 'transparent', color: palette.blue, fontSize: 10.5, fontWeight: 700, cursor: 'pointer' }}
        >
          Ver Análises ›
        </button>
      </div>
      {dashboard.projection4m.map((p, idx) => (
        <div
          key={p.monthKey}
          style={{
            padding: '8px 10px',
            background: idx % 2 === 0 ? palette.rowEven : palette.rowOdd,
            borderBottom: `1px solid ${palette.grid}`,
            display: 'flex',
            justifyContent: 'space-between',
            fontSize: 11.5,
          }}
        >
          <strong style={{ color: palette.ink }}>{formatMonthLabel(p.monthKey, true)}</strong>
          <span className="mono" style={{ color: palette.green }}>+{formatPlainNumber(p.incomeCents)}</span>
          <span className="mono" style={{ color: palette.red }}>-{formatPlainNumber(p.expenseCents)}</span>
          <strong className="mono" style={{ color: palette.blue }}>{formatPlainNumber(p.endBalanceCents)}</strong>
        </div>
      ))}

      {/* Plano de Contas Bottom Sheet */}
      <MobileBottomSheet open={planoOpen} title="Plano de Contas" onClose={() => setPlanoOpen(false)} palette={palette}>
        <div style={{ margin: -14 }}>
          <button
            type="button"
            onClick={() => {
              onSelectAccount(null);
              setPlanoOpen(false);
            }}
            style={{
              width: '100%',
              minHeight: 48,
              padding: '0 14px',
              border: 'none',
              borderBottom: `1px solid ${palette.grid}`,
              background: selectedAccountId === null ? palette.blueBg : palette.bg,
              color: palette.ink,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              fontSize: 13,
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            <span>Todos os meios</span>
            <span className="mono">{formatBrl(dashboard.availableBalanceCents)}</span>
          </button>

          <div style={{ padding: '6px 14px', background: palette.head, fontSize: 10, fontWeight: 700, color: palette.muted }}>
            CONTAS (ATIVOS)
          </div>
          {dashboard.accountOverviews.map((ov) => (
            <button
              key={ov.account.id}
              type="button"
              onClick={() => {
                onSelectAccount(ov.account.id);
                setPlanoOpen(false);
              }}
              style={{
                width: '100%',
                minHeight: 48,
                padding: '0 14px',
                border: 'none',
                borderBottom: `1px solid ${palette.grid}`,
                background: selectedAccountId === ov.account.id ? palette.blueBg : palette.bg,
                color: palette.ink,
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                fontSize: 13,
                cursor: 'pointer',
              }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                <MethodIcon kind={ov.account.kind} size={15} color={palette.accentBg} />
                <strong>{ov.account.name}</strong>
              </span>
              <span className="mono" style={{ fontWeight: 700 }}>{formatBrl(ov.currentBalanceCents)}</span>
            </button>
          ))}

          <div style={{ padding: '6px 14px', background: palette.head, fontSize: 10, fontWeight: 700, color: palette.muted }}>
            CARTÕES DE CRÉDITO (PASSIVOS)
          </div>
          {dashboard.cardSummaries.map((cs) => (
            <button
              key={cs.card.id}
              type="button"
              onClick={() => {
                onSelectAccount(cs.card.id);
                setPlanoOpen(false);
              }}
              style={{
                width: '100%',
                minHeight: 48,
                padding: '0 14px',
                border: 'none',
                borderBottom: `1px solid ${palette.grid}`,
                background: selectedAccountId === cs.card.id ? palette.blueBg : palette.bg,
                color: palette.ink,
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                fontSize: 13,
                cursor: 'pointer',
              }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                <MethodIcon kind="card" size={15} color={palette.accentBg} />
                <strong>{cs.card.name}</strong>
              </span>
              <span className="mono" style={{ fontWeight: 700, color: cs.remainingCents > 0 ? palette.red : palette.green }}>
                {cs.remainingCents > 0 ? `-${formatPlainNumber(cs.remainingCents)}` : 'R$ 0,00'}
              </span>
            </button>
          ))}
        </div>
      </MobileBottomSheet>
    </div>
  );
}
