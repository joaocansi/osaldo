import ButtonBase from '@mui/material/ButtonBase';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import {
  ArrowLeftRight,
  ListTree,
  MessageSquare,
  Plus,
  Search,
  X,
} from 'lucide-react';
import { memo, useCallback, useMemo, useRef, useState } from 'react';
import {
  type DashboardViewDto,
  type FinanceAccount,
  type FinanceTransaction,
} from '../../api/types';
import { MobileKpiSummary } from '../../components/mobile/MobileKpiSummary';
import { MobilePlanoContasSheet } from '../../components/mobile/MobilePlanoContasSheet';
import { MobileProjectionBar } from '../../components/mobile/MobileProjectionBar';
import { MobilePullToRefresh } from '../../components/mobile/MobilePullToRefresh';
import { MobileSwipeableTxRow } from '../../components/mobile/MobileSwipeableTxRow';
import { MobileTransactionSheet } from '../../components/mobile/MobileTransactionSheet';
import { AdaptiveModal } from '../../components/shared/AdaptiveModal';
import { LedgerButton } from '../../components/shared/LedgerButton';
import { ToolbarDivider } from '../../components/shared/ToolbarDivider';
import { blurActiveElement } from '../../hooks/useMobileViewport';
import { usePrivacyMode } from '../../hooks/usePrivacyMode';
import type { ClassicPalette } from '../../theme/classicTokens';
import { groupByDate } from '../../utils/dateGrouping';
import { triggerHaptic } from '../../utils/haptics';

const STATUS_TOGGLE_SX = { height: 32, py: 0, fontSize: 11.5 } as const;

interface MobileRazaoViewProps {
  dashboard: DashboardViewDto;
  accounts: FinanceAccount[];
  selectedAccountId: string | null;
  syncConnected: boolean;
  palette: ClassicPalette;
  onRefresh: () => Promise<void>;
  onSelectAccount: (id: string | null) => void;
  onNewExpense: () => void;
  onTransfer: () => void;
  onOpenConsultas: () => void;
  onOpenAnalytics: () => void;
  onTogglePaid: (tx: FinanceTransaction) => void;
  onEditTx: (tx: FinanceTransaction) => void;
  onDeleteTx: (tx: FinanceTransaction) => void;
}

/**
 * Mobile Classic `Razão` view:
 * - 2-level KPI header (`Saldo Disponível` + `Projetado` + collapsible breakdown strip)
 * - Compact single-row toolbar with on-demand Search & Status filter
 * - Date-grouped ledger (`HOJE`, `ONTEM`, `DD MMM`) with swipe-to-pay & swipe-to-delete
 * - Native-feeling Pull-to-Refresh syncing with Google Drive
 */
export const MobileRazaoView = memo(function MobileRazaoView({
  dashboard,
  accounts,
  selectedAccountId,
  syncConnected,
  palette,
  onRefresh,
  onSelectAccount,
  onNewExpense,
  onTransfer,
  onOpenConsultas,
  onOpenAnalytics,
  onTogglePaid,
  onEditTx,
  onDeleteTx,
}: MobileRazaoViewProps) {
  const { maskBrl } = usePrivacyMode();
  const [searchOpen, setSearchOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'paid' | 'pending'>('all');
  const [planoOpen, setPlanoOpen] = useState(false);
  const [activeTx, setActiveTx] = useState<FinanceTransaction | null>(null);
  const [confirmDeleteTx, setConfirmDeleteTx] = useState<FinanceTransaction | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const accountMap = useMemo(() => new Map(accounts.map((a) => [a.id, a])), [accounts]);
  const selectedAcc = selectedAccountId ? accountMap.get(selectedAccountId) : null;

  const hasActiveFilter = search.trim().length > 0 || statusFilter !== 'all';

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

  const dateGroups = useMemo(
    () => groupByDate(filteredRows, (row) => row.tx.date),
    [filteredRows],
  );

  const handleToggleSearch = useCallback(() => {
    triggerHaptic('selection');
    setSearchOpen((prev) => {
      const next = !prev;
      if (next) {
        setTimeout(() => searchInputRef.current?.focus(), 60);
      } else {
        blurActiveElement();
      }
      return next;
    });
  }, []);

  const handleRequestSwipeDelete = useCallback(
    (tx: FinanceTransaction) => {
      if (tx.seriesId || tx.installmentGroupId) {
        onDeleteTx(tx);
      } else {
        setConfirmDeleteTx(tx);
      }
    },
    [onDeleteTx],
  );

  let flatRowIndex = 0;

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-saldo-bg">
      <MobilePullToRefresh onRefresh={onRefresh} syncConnected={syncConnected}>
        <MobileKpiSummary dashboard={dashboard} />

        {/* Compact Single-Row Action Toolbar + On-Demand Search */}
        <div className="flex flex-col gap-2 border-b border-saldo-border bg-saldo-toolbar px-2.5 py-2">
          <div className="flex items-center gap-1.5">
            <LedgerButton
              palette={palette}
              variant={selectedAcc ? 'primary' : 'secondary'}
              compact
              onClick={() => {
                blurActiveElement();
                setPlanoOpen(true);
              }}
              className="min-h-9 min-w-0 flex-1"
            >
              <ListTree size={13} />
              <span className="truncate">{selectedAcc ? selectedAcc.name : 'Plano de Contas'}</span>
            </LedgerButton>
            {selectedAcc && (
              <ButtonBase
                type="button"
                aria-label="Limpar filtro de conta"
                onClick={() => {
                  triggerHaptic('selection');
                  onSelectAccount(null);
                }}
                className="ledger-btn ledger-btn--secondary inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-[3px] border border-saldo-border bg-saldo-bg text-saldo-muted transition-transform duration-75 active:scale-95 active:bg-saldo-hover-surface"
              >
                <X size={14} />
              </ButtonBase>
            )}
            <ToolbarDivider palette={palette} height={18} />
            <LedgerButton palette={palette} compact onClick={onTransfer} className="min-h-9">
              <ArrowLeftRight size={13} /> Transf.
            </LedgerButton>
            <LedgerButton palette={palette} compact onClick={onOpenConsultas} className="min-h-9">
              <MessageSquare size={13} /> IA
            </LedgerButton>
            <ButtonBase
              type="button"
              aria-label={searchOpen ? 'Fechar busca e filtros' : 'Buscar e filtrar'}
              aria-expanded={searchOpen}
              onClick={handleToggleSearch}
              className={`ledger-btn relative inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-[3px] border transition-transform duration-75 active:scale-95 ${
                searchOpen || hasActiveFilter
                  ? 'ledger-btn--primary border-saldo-accent-bg bg-saldo-accent-bg text-saldo-accent-ink'
                  : 'ledger-btn--secondary border-saldo-border bg-saldo-bg text-saldo-ink active:bg-saldo-hover-surface'
              }`}
            >
              <Search size={15} />
              {hasActiveFilter && !searchOpen && (
                <span className="absolute top-1 right-1 h-1.5 w-1.5 rounded-full bg-amber-300" />
              )}
            </ButtonBase>
          </div>

          {searchOpen && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                blurActiveElement();
              }}
              className="flex flex-col gap-1.5"
            >
              <div className="ledger-input flex h-10 items-center gap-[7px] rounded-[3px] border border-saldo-border bg-saldo-bg pr-2 pl-2.5">
                <Search size={15} color={palette.muted} className="shrink-0" />
                <input
                  ref={searchInputRef}
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Filtrar descrição, categoria, meio..."
                  className="w-full min-w-0 flex-1 border-0 bg-transparent text-sm text-saldo-ink outline-none"
                />
                {search.length > 0 && (
                  <ButtonBase
                    type="button"
                    aria-label="Limpar busca"
                    onClick={() => {
                      triggerHaptic('selection');
                      setSearch('');
                    }}
                    className="inline-flex h-[30px] w-[30px] shrink-0 cursor-pointer items-center justify-center rounded-[3px] border-0 bg-transparent text-saldo-muted transition-transform duration-75 active:scale-90 active:bg-saldo-hover-surface"
                  >
                    <X size={15} />
                  </ButtonBase>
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
                <ToggleButton value="all" sx={STATUS_TOGGLE_SX}>
                  Todos
                </ToggleButton>
                <ToggleButton value="pending" sx={STATUS_TOGGLE_SX}>
                  Pendentes
                </ToggleButton>
                <ToggleButton value="paid" sx={STATUS_TOGGLE_SX}>
                  Pagos
                </ToggleButton>
              </ToggleButtonGroup>
            </form>
          )}
        </div>

        {/* Ledger Section Header */}
        <div className="flex items-center justify-between border-b border-saldo-border bg-saldo-head px-3 py-1.5 text-[10px] font-bold text-saldo-ink">
          <span>RAZÃO DE LANÇAMENTOS ({filteredRows.length})</span>
          <span className="tabular text-saldo-muted">
            Base: {maskBrl(dashboard.openingBaseCents)}
          </span>
        </div>

        {/* Date-Grouped Swipeable Ledger Rows or Actionable Empty State */}
        {filteredRows.length === 0 ? (
          <div className="flex flex-col items-center gap-3 px-6 py-9 text-center">
            <p className="m-0 text-[13px] font-semibold text-saldo-ink">
              {hasActiveFilter || selectedAcc
                ? 'Nenhum lançamento encontrado com os filtros ativos.'
                : 'Nenhum lançamento neste período.'}
            </p>
            <p className="m-0 text-xs text-saldo-muted">
              {hasActiveFilter || selectedAcc
                ? 'Limpe os filtros para ver todo o mês.'
                : 'Toque no botão abaixo ou no + central para registrar sua primeira movimentação.'}
            </p>
            {hasActiveFilter || selectedAcc ? (
              <LedgerButton
                palette={palette}
                compact
                onClick={() => {
                  setSearch('');
                  setStatusFilter('all');
                  onSelectAccount(null);
                }}
              >
                Limpar filtros
              </LedgerButton>
            ) : (
              <LedgerButton palette={palette} variant="primary" compact onClick={onNewExpense}>
                <Plus size={14} /> Novo lançamento
              </LedgerButton>
            )}
          </div>
        ) : (
          dateGroups.map((group) => (
            <div key={group.dateIso}>
              <div className="border-b border-saldo-grid bg-saldo-sub-head px-3 py-1 text-[10px] font-bold tracking-[0.04em] text-saldo-muted">
                {group.label}
              </div>
              {group.items.map(({ tx, runningBalanceCents }) => {
                const isOdd = flatRowIndex++ % 2 === 1;
                return (
                  <MobileSwipeableTxRow
                    key={tx.id}
                    tx={tx}
                    method={accountMap.get(tx.accountId)}
                    runningBalanceCents={runningBalanceCents}
                    isOdd={isOdd}
                    palette={palette}
                    onPress={setActiveTx}
                    onTogglePaid={onTogglePaid}
                    onRequestDelete={handleRequestSwipeDelete}
                  />
                );
              })}
            </div>
          ))
        )}
      </MobilePullToRefresh>

      <MobileProjectionBar
        projection4m={dashboard.projection4m}
        palette={palette}
        onOpenAnalytics={onOpenAnalytics}
      />

      <MobileTransactionSheet
        tx={activeTx}
        accounts={accounts}
        palette={palette}
        onClose={() => setActiveTx(null)}
        onTogglePaid={onTogglePaid}
        onEdit={onEditTx}
        onDelete={onDeleteTx}
      />

      <MobilePlanoContasSheet
        open={planoOpen}
        dashboard={dashboard}
        selectedAccountId={selectedAccountId}
        palette={palette}
        onSelectAccount={onSelectAccount}
        onClose={() => setPlanoOpen(false)}
      />

      {/* Safe Confirmation Modal for Single-Transaction Swipe Delete */}
      <AdaptiveModal
        platform="mobile"
        open={Boolean(confirmDeleteTx)}
        title="Excluir lançamento"
        onClose={() => setConfirmDeleteTx(null)}
        palette={palette}
        footer={
          <div className="grid w-full grid-cols-2 gap-2">
            <LedgerButton
              palette={palette}
              fullWidth
              className="min-h-[42px]"
              onClick={() => setConfirmDeleteTx(null)}
            >
              Cancelar
            </LedgerButton>
            <LedgerButton
              palette={palette}
              variant="danger"
              fullWidth
              className="min-h-[42px]"
              onClick={() => {
                const target = confirmDeleteTx;
                setConfirmDeleteTx(null);
                if (target) onDeleteTx(target);
              }}
            >
              Excluir
            </LedgerButton>
          </div>
        }
      >
        <p className="m-0 text-[13px] leading-relaxed text-saldo-ink">
          Deseja excluir <strong>{confirmDeleteTx?.name}</strong>? Esta ação não pode ser desfeita.
        </p>
      </AdaptiveModal>
    </div>
  );
});
