import Box from '@mui/material/Box';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import {
  ArrowLeftRight,
  ListTree,
  MessageSquare,
  Search,
  X,
} from 'lucide-react';
import { memo, useMemo, useRef, useState } from 'react';
import {
  formatBrl,
  formatDayMonth,
  formatMonthLabel,
  formatPlainNumber,
  type DashboardViewDto,
  type FinanceAccount,
  type FinanceTransaction,
} from '../../api/types';
import { AdaptiveModal } from '../../components/shared/AdaptiveModal';
import { MobileTransactionSheet } from '../../components/mobile/MobileTransactionSheet';
import { CategoryIcon } from '../../components/shared/CategoryIcon';
import { LedgerButton } from '../../components/shared/LedgerButton';
import { MethodIcon } from '../../components/shared/MethodIcon';
import { StatusBadge } from '../../components/shared/StatusBadge';
import { ToolbarDivider } from '../../components/shared/ToolbarDivider';
import { blurActiveElement } from '../../hooks/useMobileViewport';
import type { ClassicPalette } from '../../theme/classicTokens';
import { triggerHaptic } from '../../utils/haptics';

const SWIPE_OPEN_DELTA_PX = 24;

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
 * Mobile Classic `Razão` view optimized for long descriptions and large BRL values:
 * - Breathable 2-column accounting KPI grid (never cramped 3-column)
 * - Structured 2-strip zebra rows (full description + amount on top; status, date, method & balance below)
 * - Tap any row to inspect full details and Edit/Delete inside `MobileTransactionSheet`
 * - Collapsible 4-month Projection panel (hidden by default; expands on demand)
 */
export const MobileRazaoView = memo(function MobileRazaoView({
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
  const [projOpen, setProjOpen] = useState(false);
  const [activeTx, setActiveTx] = useState<FinanceTransaction | null>(null);
  const swipeStartYRef = useRef<number | null>(null);

  const lastProj = dashboard.projection4m[dashboard.projection4m.length - 1];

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
    {
      l: 'SALDO DISPONÍVEL',
      v: formatBrl(dashboard.availableBalanceCents),
      s: `${dashboard.accountOverviews.length} contas ativas`,
      c: palette.ink,
      hero: true,
    },
    {
      l: 'PROJETADO FIM MÊS',
      v: formatBrl(dashboard.projectedEndOfMonthCents),
      s: 'Após pend. + faturas',
      c: palette.blue,
      hero: true,
    },
    { l: 'ENTRADAS', v: formatBrl(dashboard.monthIncomeCents, true), c: palette.green, hero: false },
    { l: 'SAÍDAS', v: formatBrl(-dashboard.monthExpenseCents), c: palette.red, hero: false },
    {
      l: 'FATURAS ABERTAS',
      v: formatBrl(dashboard.openCardsCents),
      c: dashboard.openCardsCents > 0 ? palette.red : palette.green,
      hero: false,
    },
    {
      l: `RESULTADO (${marginPct}%)`,
      v: formatBrl(dashboard.netResultCents, true),
      c: dashboard.netResultCents >= 0 ? palette.green : palette.red,
      hero: false,
    },
  ];

  return (
    <div style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', background: palette.bg, overflow: 'hidden' }}>
      <div style={{ flex: 1, overflowY: 'auto', overscrollBehaviorY: 'contain', WebkitOverflowScrolling: 'touch' }}>
        {/* Breathable 2-Column KPI Ledger Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', borderBottom: `1px solid ${palette.border}` }}>
        {kpis.map((k, idx) => (
          <div
            key={k.l}
            style={{
              padding: k.hero ? '9px 11px' : '7px 11px',
              background: k.hero ? palette.toolbar : palette.bg,
              borderRight: idx % 2 === 0 ? `1px solid ${palette.grid}` : 'none',
              borderBottom: idx < 4 ? `1px solid ${palette.grid}` : 'none',
            }}
          >
            <div style={{ fontSize: 8.5, fontWeight: 700, letterSpacing: '0.03em', color: palette.muted }}>
              {k.l}
            </div>
            <div
              className="tabular"
              style={{
                fontSize: k.hero ? 15 : 13.5,
                fontWeight: 800,
                color: k.c,
                marginTop: 2,
                whiteSpace: 'nowrap',
              }}
            >
              {k.v}
            </div>
            {k.s && <div style={{ fontSize: 9.5, color: palette.muted, marginTop: 1 }}>{k.s}</div>}
          </div>
        ))}
      </div>

      {/* Action & Filter Toolbar */}
      <div
        style={{
          padding: '8px 10px',
          background: palette.toolbar,
          borderBottom: `1px solid ${palette.border}`,
          display: 'flex',
          flexDirection: 'column',
          gap: 7,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <LedgerButton
            palette={palette}
            variant={selectedAcc ? 'primary' : 'secondary'}
            compact
            onClick={() => {
              blurActiveElement();
              setPlanoOpen(true);
            }}
            style={{ flex: 1, minHeight: 36 }}
          >
            <ListTree size={13} /> {selectedAcc ? selectedAcc.name : 'Plano de Contas'}
          </LedgerButton>
          {selectedAcc && (
            <button
              type="button"
              aria-label="Limpar filtro de conta"
              onClick={() => {
                triggerHaptic('selection');
                onSelectAccount(null);
              }}
              style={{
                width: 36,
                height: 36,
                borderRadius: 3,
                border: `1px solid ${palette.border}`,
                background: palette.bg,
                color: palette.muted,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                flexShrink: 0,
              }}
            >
              <X size={14} />
            </button>
          )}
          <ToolbarDivider palette={palette} height={18} />
          <LedgerButton palette={palette} compact onClick={onTransfer} style={{ minHeight: 36 }}>
            <ArrowLeftRight size={13} /> Transf.
          </LedgerButton>
          <LedgerButton palette={palette} compact onClick={onOpenConsultas} style={{ minHeight: 36 }}>
            <MessageSquare size={13} /> IA
          </LedgerButton>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            blurActiveElement();
          }}
          style={{ display: 'flex', flexDirection: 'column', gap: 6 }}
        >
          <div
            className="ledger-input"
            style={{
              height: 40,
              padding: '0 8px 0 10px',
              borderRadius: 3,
              border: `1px solid ${palette.border}`,
              background: palette.bg,
              display: 'flex',
              alignItems: 'center',
              gap: 7,
            }}
          >
            <Search size={15} color={palette.muted} style={{ flexShrink: 0 }} />
            <input
              type="search"
              enterKeyHint="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filtrar descrição, categoria, meio..."
              style={{
                flex: 1,
                minWidth: 0,
                width: '100%',
                border: 'none',
                outline: 'none',
                background: 'transparent',
                color: palette.ink,
                fontSize: 14,
              }}
            />
            {search.length > 0 && (
              <button
                type="button"
                aria-label="Limpar busca"
                onClick={() => {
                  triggerHaptic('selection');
                  setSearch('');
                }}
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: 3,
                  border: 'none',
                  background: 'transparent',
                  color: palette.muted,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  flexShrink: 0,
                }}
              >
                <X size={15} />
              </button>
            )}
          </div>

          <ToggleButtonGroup
            exclusive
            fullWidth
            size="small"
            value={statusFilter}
            onChange={(_e, next: 'all' | 'paid' | 'pending' | null) => {
              if (next) {
                triggerHaptic('selection');
                setStatusFilter(next);
              }
            }}
            aria-label="Filtrar situação dos lançamentos"
          >
            <ToggleButton value="all" sx={{ height: 32, py: 0, fontSize: 11.5 }}>
              Todos
            </ToggleButton>
            <ToggleButton value="pending" sx={{ height: 32, py: 0, fontSize: 11.5 }}>
              Pendentes
            </ToggleButton>
            <ToggleButton value="paid" sx={{ height: 32, py: 0, fontSize: 11.5 }}>
              Pagos
            </ToggleButton>
          </ToggleButtonGroup>
        </form>
      </div>

      {/* Ledger Header */}
      <div
        style={{
          padding: '7px 11px',
          background: palette.head,
          borderBottom: `1px solid ${palette.border}`,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          fontSize: 10,
          fontWeight: 700,
          color: palette.ink,
        }}
      >
        <span>RAZÃO DE LANÇAMENTOS ({filteredRows.length})</span>
        <span className="tabular" style={{ color: palette.muted }}>
          Base: {formatBrl(dashboard.openingBaseCents)}
        </span>
      </div>

      {/* Structured 2-Strip Ledger Rows (Tap to open Detail & Action Sheet) */}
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
              onClick={() => setActiveTx(tx)}
              className="ledger-row"
              style={{
                padding: '10px 11px',
                background: idx % 2 === 0 ? palette.rowEven : palette.rowOdd,
                borderBottom: `1px solid ${palette.grid}`,
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
                cursor: 'pointer',
              }}
            >
              {/* Strip 1: Category Icon + Full Description (up to 2 lines) + Prominent Amount */}
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 7, minWidth: 0, flex: 1 }}>
                  <span
                    style={{
                      width: 22,
                      height: 22,
                      borderRadius: 3,
                      background: palette.toolbar,
                      border: `1px solid ${palette.grid}`,
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                      marginTop: 1,
                    }}
                  >
                    <CategoryIcon category={tx.category} size={12} color={palette.muted} />
                  </span>
                  <div
                    style={{
                      fontSize: 12.5,
                      fontWeight: 600,
                      lineHeight: 1.3,
                      color: palette.ink,
                      display: '-webkit-box',
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: 'vertical',
                      overflow: 'hidden',
                    }}
                  >
                    {tx.name}
                  </div>
                </div>

                <span
                  className="tabular"
                  style={{
                    fontSize: 13.5,
                    fontWeight: 800,
                    color: isIncome ? palette.green : palette.red,
                    whiteSpace: 'nowrap',
                    flexShrink: 0,
                  }}
                >
                  {formatBrl(isIncome ? tx.amountCents : -tx.amountCents, isIncome)}
                </span>
              </div>

              {/* Strip 2: Status + Recurrence + Date + Payment Method | Running Balance */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                <div
                  style={{ display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'wrap', fontSize: 10.5, color: palette.muted, minWidth: 0 }}
                >
                  <StatusBadge
                    label={tx.status === 'paid' ? 'PAGO' : 'PEND'}
                    tone={tx.status === 'paid' ? 'green' : 'amber'}
                    palette={palette}
                    onClick={() => onTogglePaid(tx)}
                  />
                  {tx.installmentCount > 1 && (
                    <StatusBadge
                      label={`${tx.installmentNumber}/${tx.installmentCount}`}
                      tone="blue"
                      palette={palette}
                    />
                  )}
                  {(tx.seriesId || tx.recurrence === 'monthly') && (
                    <StatusBadge label="∞" tone="blue" palette={palette} />
                  )}
                  <span className="tabular">{formatDayMonth(tx.date)}</span>
                  <span>·</span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                    <MethodIcon kind={method?.kind} size={11} color={palette.muted} />
                    <span>{method?.name ?? 'Removido'}</span>
                  </span>
                </div>

                <span className="tabular" style={{ fontSize: 10, color: palette.muted, whiteSpace: 'nowrap', flexShrink: 0 }}>
                  Acum. {formatPlainNumber(runningBalanceCents)}
                </span>
              </div>
            </div>
          );
        })
      )}

      </div>

      {/* Swipeable Edge Peek Bar for 4-Month Projection (Tap or Swipe Up -> MUI SwipeableDrawer) */}
      <Box
        role="button"
        tabIndex={0}
        aria-label="Abrir projeção de 4 meses"
        onClick={() => setProjOpen(true)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setProjOpen(true);
          }
        }}
        onTouchStart={(e) => {
          swipeStartYRef.current = e.touches[0]?.clientY ?? null;
        }}
        onTouchMove={(e) => {
          const startY = swipeStartYRef.current;
          const curY = e.touches[0]?.clientY;
          if (startY !== null && curY !== undefined && startY - curY > SWIPE_OPEN_DELTA_PX) {
            swipeStartYRef.current = null;
            setProjOpen(true);
          }
        }}
        onTouchEnd={() => {
          swipeStartYRef.current = null;
        }}
        sx={{
          flexShrink: 0,
          bgcolor: palette.head,
          borderTop: `1px solid ${palette.border}`,
          borderTopLeftRadius: '10px',
          borderTopRightRadius: '10px',
          px: '12px',
          pt: '5px',
          pb: '8px',
          cursor: 'pointer',
          userSelect: 'none',
          touchAction: 'none',
          boxShadow: '0 -4px 12px rgba(0, 0, 0, 0.14)',
          '&:hover': { bgcolor: palette.hoverSurface },
        }}
      >
        <Box
          sx={{
            width: 34,
            height: 3.5,
            borderRadius: '2px',
            bgcolor: palette.border,
            mx: 'auto',
            mb: '5px',
          }}
        />
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 10.5 }}>
          <span style={{ color: palette.ink }}>
            <strong>PROJEÇÃO (4 MESES)</strong>{' '}
            <span style={{ color: palette.muted, fontWeight: 500 }}>· Puxe ou toque</span>
          </span>
          {lastProj && (
            <span className="tabular" style={{ color: palette.blue, fontWeight: 700 }}>
              {formatMonthLabel(lastProj.monthKey, true)}: {formatBrl(lastProj.endBalanceCents)}
            </span>
          )}
        </Box>
      </Box>

      {/* 4-Month Projection MUI SwipeableDrawer */}
      <AdaptiveModal
        platform="mobile"
        open={projOpen}
        title="Projeção (4 meses)"
        onClose={() => setProjOpen(false)}
        palette={palette}
        footer={
          <LedgerButton
            palette={palette}
            variant="primary"
            fullWidth
            onClick={() => {
              setProjOpen(false);
              onOpenAnalytics();
            }}
          >
            Ver Análises completas ›
          </LedgerButton>
        }
      >
        <div style={{ margin: -12 }}>
          {dashboard.projection4m.map((p, idx) => (
            <div
              key={p.monthKey}
              style={{
                padding: '10px 14px',
                background: idx % 2 === 0 ? palette.rowEven : palette.rowOdd,
                borderBottom: `1px solid ${palette.grid}`,
                display: 'flex',
                flexDirection: 'column',
                gap: 4,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12.5 }}>
                <strong style={{ color: palette.ink }}>{formatMonthLabel(p.monthKey, true)}</strong>
                <strong className="tabular" style={{ color: palette.blue }}>
                  Final: {formatBrl(p.endBalanceCents)}
                </strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 11 }}>
                <span className="tabular" style={{ color: palette.green }}>
                  Entradas: {formatBrl(p.incomeCents, true)}
                </span>
                <span className="tabular" style={{ color: palette.red }}>
                  Saídas: {formatBrl(-p.expenseCents)}
                </span>
              </div>
            </div>
          ))}
        </div>
      </AdaptiveModal>

      {/* Tap-Row Detail & Action Bottom Sheet */}
      <MobileTransactionSheet
        tx={activeTx}
        accounts={accounts}
        palette={palette}
        onClose={() => setActiveTx(null)}
        onTogglePaid={onTogglePaid}
        onEdit={onEditTx}
        onDelete={onDeleteTx}
      />

      {/* Plano de Contas Bottom Sheet */}
      <AdaptiveModal platform="mobile" open={planoOpen} title="Plano de Contas" onClose={() => setPlanoOpen(false)} palette={palette}>
        <div style={{ margin: -12 }}>
          <button
            type="button"
            onClick={() => {
              onSelectAccount(null);
              setPlanoOpen(false);
            }}
            className="ledger-row"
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
            <span className="tabular">{formatBrl(dashboard.availableBalanceCents)}</span>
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
              className="ledger-row"
              style={{
                width: '100%',
                minHeight: 48,
                padding: '8px 14px',
                border: 'none',
                borderBottom: `1px solid ${palette.grid}`,
                background: selectedAccountId === ov.account.id ? palette.blueBg : palette.bg,
                color: palette.ink,
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 10,
                fontSize: 13,
                cursor: 'pointer',
                textAlign: 'left',
              }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                <MethodIcon kind={ov.account.kind} size={15} color={palette.blue} />
                <strong style={{ lineHeight: 1.25 }}>{ov.account.name}</strong>
              </span>
              <span className="tabular" style={{ fontWeight: 700, whiteSpace: 'nowrap' }}>
                {formatBrl(ov.currentBalanceCents)}
              </span>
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
              className="ledger-row"
              style={{
                width: '100%',
                minHeight: 48,
                padding: '8px 14px',
                border: 'none',
                borderBottom: `1px solid ${palette.grid}`,
                background: selectedAccountId === cs.card.id ? palette.blueBg : palette.bg,
                color: palette.ink,
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 10,
                fontSize: 13,
                cursor: 'pointer',
                textAlign: 'left',
              }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                <MethodIcon kind="card" size={15} color={palette.blue} />
                <strong style={{ lineHeight: 1.25 }}>{cs.card.name}</strong>
              </span>
              <span
                className="tabular"
                style={{ fontWeight: 700, color: cs.remainingCents > 0 ? palette.red : palette.green, whiteSpace: 'nowrap' }}
              >
                {cs.remainingCents > 0 ? formatBrl(-cs.remainingCents) : 'R$ 0,00'}
              </span>
            </button>
          ))}
        </div>
      </AdaptiveModal>
    </div>
  );
});
